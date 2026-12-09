import hashlib
import os
import unittest
from urllib.parse import parse_qs, urlparse
from unittest.mock import patch

os.environ["DATABASE_URL"] = "sqlite:///:memory:"

from fastapi import HTTPException
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from database import Base
from email_service import ConfiguracionCorreo
from main import restablecer_contrasena, solicitar_recuperacion
from security import verificar_password
from usuarios.models.models import Cliente, PasswordResetToken
from usuarios.schemas.schemas import PasswordResetConfirmIn, PasswordResetRequestIn


class RecuperacionPasswordTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        Base.metadata.create_all(self.engine)
        self.db = Session(self.engine)
        self.cliente = Cliente(
            nombre="Ana",
            apellido="Pérez",
            correo="ana@example.com",
            password_hash="hash-anterior",
        )
        self.db.add(self.cliente)
        self.db.commit()
        self.config = ConfiguracionCorreo(
            host="smtp.example.com",
            puerto=587,
            usuario="sender@example.com",
            password="test-password",
            remitente="sender@example.com",
            url_frontend="https://crownwear.example.com",
        )

    def tearDown(self):
        self.db.close()
        Base.metadata.drop_all(self.engine)
        self.engine.dispose()

    def solicitar_token(self):
        with (
            patch("main.obtener_configuracion_correo", return_value=self.config),
            patch("main.enviar_correo_recuperacion") as enviar,
        ):
            respuesta = solicitar_recuperacion(
                PasswordResetRequestIn(correo="ana@example.com"), self.db
            )
        enlace = enviar.call_args.args[2]
        token = parse_qs(urlparse(enlace).query)["token"][0]
        return respuesta, token, enviar

    def test_solicitud_envia_enlace_con_token_y_respuesta_generica(self):
        respuesta, token, enviar = self.solicitar_token()

        self.assertIn("Si el correo está registrado", respuesta["message"])
        self.assertTrue(token)
        enviar.assert_called_once()
        self.assertEqual(enviar.call_args.args[0], self.cliente.correo)
        self.assertEqual(
            self.db.scalar(select(PasswordResetToken)).usuario_id,
            self.cliente.id,
        )

    def test_correo_desconocido_no_envia_mensaje(self):
        with patch("main.enviar_correo_recuperacion") as enviar:
            respuesta = solicitar_recuperacion(
                PasswordResetRequestIn(correo="desconocido@example.com"), self.db
            )

        self.assertIn("Si el correo está registrado", respuesta["message"])
        enviar.assert_not_called()

    def test_token_valido_cambia_contrasena_y_se_invalida(self):
        _, token, _ = self.solicitar_token()
        datos = PasswordResetConfirmIn(
            token=token,
            password="NuevaClave9!",
            password_confirmacion="NuevaClave9!",
        )

        respuesta = restablecer_contrasena(datos, self.db)

        self.assertIn("restableció correctamente", respuesta["message"])
        self.assertTrue(verificar_password("NuevaClave9!", self.cliente.password_hash))
        self.assertEqual(self.db.scalar(select(PasswordResetToken)), None)
        with self.assertRaises(HTTPException):
            restablecer_contrasena(datos, self.db)

    def test_token_expirado_se_rechaza(self):
        self.db.add(
            PasswordResetToken(
                usuario_rol="Cliente",
                usuario_id=self.cliente.id,
                token_hash=hashlib.sha256(("a" * 43).encode("utf-8")).hexdigest(),
                expira_en=0,
            )
        )
        self.db.commit()

        with self.assertRaises(HTTPException) as error:
            restablecer_contrasena(
                PasswordResetConfirmIn(
                    token="a" * 43,
                    password="NuevaClave9!",
                    password_confirmacion="NuevaClave9!",
                ),
                self.db,
            )

        self.assertEqual(error.exception.status_code, 400)


if __name__ == "__main__":
    unittest.main()
