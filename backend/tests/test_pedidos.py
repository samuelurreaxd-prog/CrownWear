import os
import unittest

os.environ["DATABASE_URL"] = "sqlite:///:memory:"

from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from database import Base
from main import crear_pedido, enviar_mensaje, iniciar_transaccion_simulada
from usuarios.models.models import Cliente, Mensaje, Pago, Pedido, Producto, Transaccion
from usuarios.schemas.schemas import (
    MensajeIn,
    PedidoIn,
    PedidoOut,
    TransaccionIn,
    TransaccionOut,
)


class PedidosTests(unittest.TestCase):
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
        self.producto = Producto(
            nombre="Buzo",
            categoria="Buzos",
            marca="CrownWear",
            precio=50000,
            stock=4,
            estado="Activo",
        )
        self.db.add_all([self.cliente, self.producto])
        self.db.commit()

    def tearDown(self):
        self.db.close()
        Base.metadata.drop_all(self.engine)
        self.engine.dispose()

    def test_crear_pedido_guarda_detalle_sin_cobrar_ni_descontar_stock(self):
        pedido = crear_pedido(
            PedidoIn(
                items=[{"producto_id": self.producto.id, "cantidad": 2}],
                telefono="+57 300 123 4567",
                direccion="Calle 10 # 20-30",
                ciudad="Medellín",
                departamento="Antioquia",
            ),
            self.db,
            self.cliente,
        )

        self.assertEqual(pedido.cliente_id, self.cliente.id)
        self.assertEqual(len(pedido.items), 1)
        self.assertEqual(pedido.items[0].nombre, "Buzo")
        self.assertEqual(pedido.items[0].precio, 50000)
        self.assertEqual(pedido.estado, "Pendiente de pago")
        self.assertEqual(pedido.subtotal, 100000)
        self.assertEqual(pedido.total, 100000)
        self.assertEqual(self.db.get(Producto, self.producto.id).stock, 4)
        salida = PedidoOut.model_validate(pedido)
        self.assertEqual(salida.cliente.nombre, "Ana")
        self.assertEqual(salida.cliente.correo, "ana@example.com")

    def test_pago_simulado_aprueba_transaccion_y_descuenta_stock(self):
        pedido = crear_pedido(
            PedidoIn(
                items=[{"producto_id": self.producto.id, "cantidad": 2}],
                telefono="+57 300 123 4567",
                direccion="Calle 10 # 20-30",
                ciudad="Medellín",
                departamento="Antioquia",
            ),
            self.db,
            self.cliente,
        )

        transaccion = iniciar_transaccion_simulada(
            TransaccionIn(pedido_id=pedido.id, metodo="Efecty"),
            self.db,
            self.cliente,
        )

        self.assertEqual(transaccion.estado, "Aprobada")
        self.assertTrue(transaccion.referencia.startswith("SIM-"))
        self.assertEqual(transaccion.proveedor, "Simulado")
        self.assertEqual(transaccion.pago.metodo, "Efecty")
        self.assertEqual(transaccion.pago.estado, "Aprobado")
        self.assertEqual(transaccion.pago.monto, pedido.total)
        salida = TransaccionOut.model_validate(transaccion)
        self.assertEqual(salida.cliente.id, self.cliente.id)
        self.assertEqual(salida.cliente.nombre, "Ana")
        self.assertEqual(salida.cliente.correo, "ana@example.com")
        transaccion_repetida = iniciar_transaccion_simulada(
            TransaccionIn(pedido_id=pedido.id, metodo="Efecty"),
            self.db,
            self.cliente,
        )
        self.assertEqual(transaccion_repetida.id, transaccion.id)
        self.db.refresh(self.producto)
        self.assertEqual(self.db.get(Producto, self.producto.id).stock, 2)
        self.assertEqual(self.db.get(Pedido, pedido.id).estado, "En proceso")
        self.assertEqual(self.db.query(Pago).count(), 1)
        self.assertEqual(self.db.query(Transaccion).count(), 1)

    def test_pedido_con_stock_insuficiente_no_guarda_ni_descuenta_parcialmente(self):
        otro_producto = Producto(
            nombre="Chaqueta",
            categoria="Chaquetas",
            marca="CrownWear",
            precio=80000,
            stock=1,
            estado="Activo",
        )
        self.db.add(otro_producto)
        self.db.commit()
        ids = (self.producto.id, otro_producto.id)

        with self.assertRaises(HTTPException):
            crear_pedido(
                PedidoIn(
                    items=[
                        {"producto_id": ids[0], "cantidad": 2},
                        {"producto_id": ids[1], "cantidad": 2},
                    ],
                    telefono="+57 300 123 4567",
                    direccion="Calle 10 # 20-30",
                    ciudad="Medellín",
                    departamento="Antioquia",
                ),
                self.db,
                self.cliente,
            )

        self.db.close()
        with Session(self.engine) as db:
            self.assertEqual(db.get(Producto, ids[0]).stock, 4)
            self.assertEqual(db.get(Producto, ids[1]).stock, 1)
            self.assertEqual(db.query(Pedido).count(), 0)

    def test_enviar_mensaje_persiste_todos_los_datos_del_formulario(self):
        datos = MensajeIn(
            nombre="Ana Pérez",
            correo="ana@example.com",
            telefono="+57 300 123 4567",
            asunto="Consulta sobre pedidos",
            mensaje="Quisiera conocer el estado de mi pedido.",
        )

        respuesta = enviar_mensaje(datos, self.db)

        guardado = self.db.query(Mensaje).one()
        self.assertEqual(respuesta["message"], "Mensaje enviado correctamente")
        self.assertEqual(guardado.telefono, "+57 300 123 4567")
        self.assertEqual(guardado.asunto, "Consulta sobre pedidos")
        self.assertEqual(guardado.mensaje, datos.mensaje)


if __name__ == "__main__":
    unittest.main()
