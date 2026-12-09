import os
import unittest
from unittest.mock import MagicMock, patch

os.environ["DATABASE_URL"] = "sqlite:///:memory:"

import httpx
from fastapi.testclient import TestClient
from pydantic import ValidationError
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from chatbot import (
    ChatbotConfigurationError,
    ChatbotProviderError,
    generar_respuesta,
)
from database import Base, get_db
from main import app
from usuarios.models.models import Administrador, Cliente, Empleado
from usuarios.schemas.schemas import ChatRequestIn


class ChatbotSchemaTests(unittest.TestCase):
    def test_acepta_historial_alternado_y_recorta_espacios(self):
        solicitud = ChatRequestIn(
            messages=[
                {"role": "user", "content": "  Hola  "},
                {"role": "assistant", "content": " ¡Hola! "},
                {"role": "user", "content": "¿Qué venden?"},
            ]
        )

        self.assertEqual(solicitud.messages[0].content, "Hola")

    def test_rechaza_historial_que_no_termina_con_usuario(self):
        with self.assertRaises(ValidationError):
            ChatRequestIn(messages=[{"role": "assistant", "content": "Respuesta"}])

    def test_rechaza_mensajes_vacios_o_mayores_al_limite(self):
        with self.assertRaises(ValidationError):
            ChatRequestIn(messages=[{"role": "user", "content": "  "}])
        with self.assertRaises(ValidationError):
            ChatRequestIn(messages=[{"role": "user", "content": "x" * 2001}])


class ChatbotServiceTests(unittest.TestCase):
    def test_requiere_clave_de_gemini(self):
        with patch.dict(os.environ, {"GEMINI_API_KEY": ""}):
            with self.assertRaises(ChatbotConfigurationError):
                generar_respuesta([{"role": "user", "content": "Hola"}])

    def test_envia_historial_al_modelo_y_devuelve_respuesta(self):
        cliente_http = MagicMock()
        respuesta = MagicMock()
        respuesta.json.return_value = {
            "candidates": [{
                "content": {
                    "parts": [{"text": " Vendemos buzos y chaquetas. "}]
                }
            }]
        }
        cliente_http.__enter__.return_value.post.return_value = respuesta

        with (
            patch.dict(
                os.environ,
                {"GEMINI_API_KEY": "test-key", "GEMINI_MODEL": "test-model"},
            ),
            patch("chatbot.httpx.Client", return_value=cliente_http),
        ):
            resultado = generar_respuesta([
                {"role": "user", "content": "¿Qué venden?"},
                {"role": "assistant", "content": "Vendemos ropa urbana."},
                {"role": "user", "content": "¿Qué prendas?"},
            ])

        solicitud = cliente_http.__enter__.return_value.post.call_args
        self.assertEqual(resultado, "Vendemos buzos y chaquetas.")
        self.assertEqual(
            solicitud.kwargs["headers"]["x-goog-api-key"], "test-key"
        )
        self.assertTrue(solicitud.args[0].endswith("/test-model:generateContent"))
        self.assertEqual(
            solicitud.kwargs["json"]["contents"][-1]["role"], "user"
        )
        self.assertEqual(
            solicitud.kwargs["json"]["contents"][-1]["parts"][0]["text"],
            "¿Qué prendas?",
        )
        self.assertEqual(
            solicitud.kwargs["json"]["contents"][-2]["role"], "model"
        )

    def test_usa_modelo_predeterminado_si_la_configuracion_esta_vacia(self):
        cliente_http = MagicMock()
        respuesta = MagicMock()
        respuesta.json.return_value = {
            "candidates": [{
                "content": {
                    "parts": [{"text": "Hola."}]
                }
            }]
        }
        cliente_http.__enter__.return_value.post.return_value = respuesta

        with (
            patch.dict(
                os.environ,
                {"GEMINI_API_KEY": "test-key", "GEMINI_MODEL": ""},
            ),
            patch(
                "chatbot.httpx.Client", return_value=cliente_http
            ) as cliente_http_mock,
        ):
            generar_respuesta([{"role": "user", "content": "Hola"}])

        solicitud = cliente_http.__enter__.return_value.post.call_args
        self.assertTrue(
            solicitud.args[0].endswith("/gemini-3.1-flash-lite:generateContent")
        )
        self.assertEqual(cliente_http_mock.call_args.kwargs["timeout"].read, 60.0)
        self.assertEqual(
            cliente_http_mock.call_args.kwargs["timeout"].connect, 10.0
        )

    def test_convierte_error_http_del_proveedor_a_error_controlado(self):
        cliente_http = MagicMock()
        respuesta_error = httpx.Response(
            429,
            json={
                "error": {
                    "status": "RESOURCE_EXHAUSTED",
                    "code": 429,
                    "message": "Do not expose provider details.",
                }
            },
        )
        cliente_http.__enter__.return_value.post.return_value.raise_for_status.side_effect = (
            httpx.HTTPStatusError(
                "rate limited",
                request=httpx.Request(
                    "POST", "https://generativelanguage.googleapis.com"
                ),
                response=respuesta_error,
            )
        )

        with (
            patch.dict(os.environ, {"GEMINI_API_KEY": "test-key"}),
            patch("chatbot.httpx.Client", return_value=cliente_http),
        ):
            with self.assertRaises(ChatbotProviderError) as error:
                generar_respuesta([{"role": "user", "content": "Hola"}])
        self.assertIn("cuota", str(error.exception))
        self.assertNotIn("Do not expose", str(error.exception))

    def test_error_de_autenticacion_indica_revisar_la_clave_de_gemini(self):
        cliente_http = MagicMock()
        respuesta_error = httpx.Response(
            400,
            json={
                "error": {
                    "status": "INVALID_ARGUMENT",
                    "details": [{
                        "reason": "API_KEY_INVALID",
                    }],
                }
            },
        )
        cliente_http.__enter__.return_value.post.return_value.raise_for_status.side_effect = (
            httpx.HTTPStatusError(
                "unauthorized",
                request=httpx.Request(
                    "POST", "https://generativelanguage.googleapis.com"
                ),
                response=respuesta_error,
            )
        )

        with (
            patch.dict(os.environ, {"GEMINI_API_KEY": "test-key"}),
            patch("chatbot.httpx.Client", return_value=cliente_http),
        ):
            with self.assertRaises(ChatbotProviderError) as error:
                generar_respuesta([{"role": "user", "content": "Hola"}])
        self.assertIn("GEMINI_API_KEY", str(error.exception))

    def test_error_de_modelo_indica_que_modelo_fallo(self):
        cliente_http = MagicMock()
        respuesta_error = httpx.Response(
            404,
            json={
                "error": {
                    "status": "NOT_FOUND",
                    "code": 404,
                }
            },
        )
        cliente_http.__enter__.return_value.post.return_value.raise_for_status.side_effect = (
            httpx.HTTPStatusError(
                "not found",
                request=httpx.Request(
                    "POST", "https://generativelanguage.googleapis.com"
                ),
                response=respuesta_error,
            )
        )

        with (
            patch.dict(
                os.environ,
                {"GEMINI_API_KEY": "test-key", "GEMINI_MODEL": "retired-model"},
            ),
            patch("chatbot.httpx.Client", return_value=cliente_http),
        ):
            with self.assertRaises(ChatbotProviderError) as error:
                generar_respuesta([{"role": "user", "content": "Hola"}])

        self.assertIn("retired-model", str(error.exception))


class ChatbotRouteTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        Base.metadata.create_all(self.engine)
        self.db = Session(self.engine)
        self.clientes = [
            Cliente(
                nombre="Ana",
                apellido="Pérez",
                correo="ana@example.com",
                password_hash="hash",
            ),
            Empleado(
                nombre="Luis",
                apellido="Gómez",
                correo="luis@example.com",
                password_hash="hash",
            ),
            Administrador(
                nombre="Eva",
                apellido="Ruiz",
                correo="eva@example.com",
                password_hash="hash",
            ),
        ]
        self.db.add_all(self.clientes)
        self.db.commit()
        for cliente in self.clientes:
            self.db.refresh(cliente)
        app.dependency_overrides[get_db] = lambda: self.db
        self.client = TestClient(app)

    def tearDown(self):
        app.dependency_overrides.clear()
        self.client.close()
        self.db.close()
        Base.metadata.drop_all(self.engine)
        self.engine.dispose()

    def test_chat_requiere_sesion_y_acepta_los_tres_roles(self):
        solicitud = {"messages": [{"role": "user", "content": "Hola"}]}
        sin_sesion = self.client.post("/chatbot", json=solicitud)
        self.assertEqual(sin_sesion.status_code, 422)

        with patch("main.generar_respuesta", return_value="Hola, ¿en qué ayudo?"):
            for cliente in self.clientes:
                with self.subTest(rol=cliente.rol):
                    respuesta = self.client.post(
                        "/chatbot",
                        json=solicitud,
                        headers={
                            "X-Usuario-Id": str(cliente.id),
                            "X-Rol": cliente.rol,
                        },
                    )
                    self.assertEqual(respuesta.status_code, 200)
                    self.assertEqual(
                        respuesta.json()["reply"], "Hola, ¿en qué ayudo?"
                    )


if __name__ == "__main__":
    unittest.main()
