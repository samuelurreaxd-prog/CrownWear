import os
import unittest
from unittest.mock import patch

os.environ["DATABASE_URL"] = "sqlite:///:memory:"

from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from database import Base
from main import crear_solicitud_servicio, responder_solicitud_servicio
from usuarios.models.models import (
    Cliente,
    Empleado,
    EmpleadoPermiso,
    Permiso,
    Servicio,
    SolicitudServicio,
)
from usuarios.schemas.schemas import (
    RespuestaSolicitudServicioIn,
    SolicitudServicioIn,
)


class SolicitudesServicioTests(unittest.TestCase):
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
            password_hash="hash",
        )
        self.empleado = Empleado(
            nombre="Luis",
            apellido="Gómez",
            correo="luis@example.com",
            password_hash="hash",
        )
        self.servicio = Servicio(
            nombre="Estampados",
            resumen="Diseños personalizados para tus prendas.",
            descripcion="Cuéntanos qué diseño quieres para tu prenda.",
            imagen="servicio1",
            estado="Activo",
        )
        self.db.add_all([self.cliente, self.empleado, self.servicio])
        permiso_servicios = Permiso(
            codigo="servicios",
            nombre="Gestionar servicios y solicitudes",
        )
        self.db.add(permiso_servicios)
        self.db.commit()
        self.db.add(
            EmpleadoPermiso(
                empleado_id=self.empleado.id,
                permiso_id=permiso_servicios.id,
            )
        )
        self.db.commit()

    def tearDown(self):
        self.db.close()
        Base.metadata.drop_all(self.engine)
        self.engine.dispose()

    def test_crea_solicitud_con_datos_de_contacto_y_cliente(self):
        solicitud = crear_solicitud_servicio(
            SolicitudServicioIn(
                servicio_id=self.servicio.id,
                telefono=" +57 300 123 4567 ",
                mensaje="Quiero un diseño personalizado.",
            ),
            self.db,
            self.cliente,
        )

        self.assertEqual(solicitud.cliente_id, self.cliente.id)
        self.assertEqual(solicitud.nombre_cliente, "Ana Pérez")
        self.assertEqual(solicitud.correo, "ana@example.com")
        self.assertEqual(solicitud.telefono, "+57 300 123 4567")
        self.assertEqual(solicitud.estado, "Pendiente")

    @patch("main.enviar_correo_respuesta_servicio")
    @patch("main.obtener_configuracion_correo", return_value=object())
    def test_respuesta_notifica_y_cambia_estado_solo_al_enviarse(
        self, _configuracion, enviar_correo
    ):
        solicitud = crear_solicitud_servicio(
            SolicitudServicioIn(
                servicio_id=self.servicio.id,
                telefono="+57 300 123 4567",
                mensaje="Necesito un ajuste en una chaqueta.",
            ),
            self.db,
            self.cliente,
        )

        actualizada = responder_solicitud_servicio(
            solicitud.id,
            RespuestaSolicitudServicioIn(
                respuesta="Claro, podemos ayudarte. Te contactaremos pronto."
            ),
            self.db,
            self.empleado,
        )

        enviar_correo.assert_called_once()
        self.assertEqual(enviar_correo.call_args.args[0], "ana@example.com")
        self.assertEqual(enviar_correo.call_args.args[4], actualizada.respuesta)
        self.assertEqual(actualizada.estado, "Respondida")
        self.assertIsNotNone(actualizada.respondido_en)

    def test_empleado_sin_permiso_no_puede_responder_solicitudes(self):
        empleado_sin_permiso = Empleado(
            nombre="Sara",
            apellido="López",
            correo="sara@example.com",
            password_hash="hash",
        )
        self.db.add(empleado_sin_permiso)
        self.db.commit()
        solicitud = crear_solicitud_servicio(
            SolicitudServicioIn(
                servicio_id=self.servicio.id,
                telefono="+57 300 123 4567",
                mensaje="Necesito un ajuste en una chaqueta.",
            ),
            self.db,
            self.cliente,
        )

        with self.assertRaises(HTTPException) as error:
            responder_solicitud_servicio(
                solicitud.id,
                RespuestaSolicitudServicioIn(
                    respuesta="Claro, podemos ayudarte."
                ),
                self.db,
                empleado_sin_permiso,
            )

        self.assertEqual(error.exception.status_code, 403)
        self.assertEqual(solicitud.estado, "Pendiente")

    @patch(
        "main.enviar_correo_respuesta_servicio",
        side_effect=OSError("SMTP no disponible"),
    )
    @patch("main.obtener_configuracion_correo", return_value=object())
    def test_fallo_de_correo_no_marca_solicitud_como_respondida(
        self, _configuracion, _enviar_correo
    ):
        solicitud = crear_solicitud_servicio(
            SolicitudServicioIn(
                servicio_id=self.servicio.id,
                telefono="+57 300 123 4567",
                mensaje="Quiero estampar una camiseta.",
            ),
            self.db,
            self.cliente,
        )

        with self.assertLogs("main", level="ERROR"):
            with self.assertRaises(HTTPException) as error:
                responder_solicitud_servicio(
                    solicitud.id,
                    RespuestaSolicitudServicioIn(
                        respuesta="Revisaremos tu solicitud."
                    ),
                    self.db,
                    self.empleado,
                )

        self.assertEqual(error.exception.status_code, 503)
        guardada = self.db.get(SolicitudServicio, solicitud.id)
        self.assertEqual(guardada.estado, "Pendiente")
        self.assertIsNone(guardada.respuesta)

    def test_rechaza_mensaje_solo_con_espacios(self):
        with self.assertRaises(ValueError):
            SolicitudServicioIn(
                servicio_id=self.servicio.id,
                telefono="+57 300 123 4567",
                mensaje="      ",
            )


if __name__ == "__main__":
    unittest.main()
