import os
import unittest

os.environ["DATABASE_URL"] = "sqlite:///:memory:"

from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from database import Base
from fastapi import HTTPException

from main import (
    actualizar_usuario,
    borrar_usuario,
    cambiar_estado_usuario,
    crear_personal,
    registrar,
)
from usuarios.models.models import (
    Administrador,
    Cliente,
    Empleado,
    Pedido,
    SolicitudServicio,
)
from usuarios.schemas.schemas import (
    EstadoIn,
    PersonalIn,
    RegistroIn,
    UsuarioUpdateIn,
)


class DatosDocumentoTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        Base.metadata.create_all(self.engine)
        self.db = Session(self.engine)

    def tearDown(self):
        self.db.close()
        Base.metadata.drop_all(self.engine)
        self.engine.dispose()

    def test_registro_guarda_tipo_y_numero_de_documento(self):
        usuario = registrar(
            RegistroIn(
                nombre="Ana",
                apellido="Pérez",
                tipo_documento="C.C",
                numero_documento="  123456789  ",
                correo="ana@example.com",
                password="RopaSegura9!",
                password_confirmacion="RopaSegura9!",
            ),
            self.db,
        )

        self.assertEqual(usuario.tipo_documento, "C.C")
        self.assertEqual(usuario.numero_documento, "123456789")

    def test_creacion_de_personal_guarda_tipo_y_numero_de_documento(self):
        administrador = Administrador(
            nombre="Eva",
            apellido="Ruiz",
            correo="eva@example.com",
            password_hash="hash",
        )
        self.db.add(administrador)
        self.db.commit()

        usuario = crear_personal(
            PersonalIn(
                nombre="Luis",
                apellido="Gómez",
                tipo_documento="T.I",
                numero_documento="987654321",
                correo="luis@example.com",
                password="RopaSegura9!",
                password_confirmacion="RopaSegura9!",
                rol="Empleado",
            ),
            self.db,
            administrador,
        )

        self.assertEqual(usuario.tipo_documento, "T.I")
        self.assertEqual(usuario.numero_documento, "987654321")

    def test_actualizar_usuario_permite_cambiar_rol_y_conserva_datos(self):
        administrador = Administrador(
            nombre="Eva",
            apellido="Ruiz",
            correo="eva@example.com",
            password_hash="admin-hash",
        )
        empleado = Empleado(
            nombre="Luis",
            apellido="Gómez",
            tipo_documento="C.C",
            numero_documento="987654321",
            correo="luis@example.com",
            password_hash="user-hash",
            estado="Inactivo",
        )
        self.db.add_all([administrador, empleado])
        self.db.commit()
        empleado_id = empleado.id

        actualizado = actualizar_usuario(
            "Empleado",
            empleado_id,
            UsuarioUpdateIn(
                nombre="Luis",
                apellido="Gómez",
                correo="luis@example.com",
                rol="Administrador",
            ),
            self.db,
            administrador,
        )

        self.assertIsInstance(actualizado, Administrador)
        self.assertEqual(actualizado.estado, "Inactivo")
        self.assertEqual(actualizado.numero_documento, "987654321")
        self.assertEqual(actualizado.password_hash, "user-hash")
        self.assertIsNone(self.db.get(Empleado, empleado_id))

    def test_no_permite_cambiar_rol_de_cliente_con_pedidos(self):
        administrador = Administrador(
            nombre="Eva",
            apellido="Ruiz",
            correo="eva@example.com",
            password_hash="admin-hash",
        )
        cliente = Cliente(
            nombre="Ana",
            apellido="Pérez",
            correo="ana@example.com",
            password_hash="user-hash",
        )
        self.db.add_all([administrador, cliente])
        self.db.commit()
        self.db.add(Pedido(cliente_id=cliente.id))
        self.db.commit()

        with self.assertRaises(HTTPException) as error:
            actualizar_usuario(
                "Cliente",
                cliente.id,
                UsuarioUpdateIn(
                    nombre="Ana",
                    apellido="Pérez",
                    correo="ana@example.com",
                    rol="Empleado",
                ),
                self.db,
                administrador,
            )

        self.assertEqual(error.exception.status_code, 409)

    def test_solicitudes_de_servicio_protegen_cambio_de_rol_y_eliminacion(self):
        administrador = Administrador(
            nombre="Eva",
            apellido="Ruiz",
            correo="eva@example.com",
            password_hash="admin-hash",
        )
        cliente = Cliente(
            nombre="Ana",
            apellido="Pérez",
            correo="ana@example.com",
            password_hash="user-hash",
        )
        self.db.add_all([administrador, cliente])
        self.db.commit()
        solicitud = SolicitudServicio(
            cliente_id=cliente.id,
            nombre_cliente="Ana Pérez",
            correo=cliente.correo,
            telefono="+57 300 123 4567",
            servicio="Cosido",
            mensaje="Necesito un ajuste de costura.",
        )
        self.db.add(solicitud)
        self.db.commit()

        with self.assertRaises(HTTPException) as cambio_error:
            actualizar_usuario(
                "Cliente",
                cliente.id,
                UsuarioUpdateIn(
                    nombre="Ana",
                    apellido="Pérez",
                    correo="ana@example.com",
                    rol="Empleado",
                ),
                self.db,
                administrador,
            )
        with self.assertRaises(HTTPException) as eliminacion_error:
            borrar_usuario("Cliente", cliente.id, self.db, administrador)

        self.assertEqual(cambio_error.exception.status_code, 409)
        self.assertEqual(eliminacion_error.exception.status_code, 409)

    def test_no_permite_deshabilitar_al_ultimo_administrador_activo(self):
        administrador = Administrador(
            nombre="Eva",
            apellido="Ruiz",
            correo="eva@example.com",
            password_hash="admin-hash",
        )
        self.db.add(administrador)
        self.db.commit()

        with self.assertRaises(HTTPException) as error:
            cambiar_estado_usuario(
                "Administrador",
                administrador.id,
                EstadoIn(estado="Inactivo"),
                self.db,
                administrador,
            )

        self.assertEqual(error.exception.status_code, 409)


if __name__ == "__main__":
    unittest.main()
