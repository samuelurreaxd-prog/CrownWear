import os
import unittest
from datetime import date

from pydantic import ValidationError

os.environ["DATABASE_URL"] = "sqlite:///:memory:"

from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from database import Base
from main import (
    consultar_graficas_dashboard,
    crear_pedido,
    enviar_mensaje,
    iniciar_transaccion_simulada,
)
from usuarios.models.models import (
    Cliente,
    Mensaje,
    Pago,
    Pedido,
    PedidoItem,
    Producto,
    Transaccion,
)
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

    def test_pedido_rechaza_mas_de_99_unidades_en_total(self):
        with self.assertRaises(ValidationError) as contexto:
            PedidoIn(
                items=[{"producto_id": self.producto.id, "cantidad": 100}],
                telefono="+57 300 123 4567",
                direccion="Calle 10 # 20-30",
                ciudad="Medellín",
                departamento="Antioquia",
            )
        self.assertIn("realiza otro pedido", str(contexto.exception))

    def test_pedido_rechaza_100_unidades_repartidas_entre_productos(self):
        with self.assertRaises(ValidationError) as contexto:
            PedidoIn(
                items=[
                    {"producto_id": self.producto.id, "cantidad": 50},
                    {"producto_id": self.producto.id + 1, "cantidad": 50},
                ],
                telefono="+57 300 123 4567",
                direccion="Calle 10 # 20-30",
                ciudad="Medellín",
                departamento="Antioquia",
            )
        self.assertIn("99 productos en total", str(contexto.exception))

    def test_pedido_admite_99_unidades_repartidas_entre_productos(self):
        pedido = PedidoIn(
            items=[
                {"producto_id": self.producto.id, "cantidad": 50},
                {"producto_id": self.producto.id + 1, "cantidad": 49},
            ],
            telefono="+57 300 123 4567",
            direccion="Calle 10 # 20-30",
            ciudad="Medellín",
            departamento="Antioquia",
        )

        self.assertEqual(sum(item.cantidad for item in pedido.items), 99)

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

    def test_graficas_cuentan_solo_ventas_aprobadas_de_los_ultimos_doce_meses(self):
        chaqueta = Producto(
            nombre="Chaqueta",
            categoria="Chaquetas",
            marca="CrownWear",
            precio=80000,
            stock=5,
            estado="Activo",
        )
        self.db.add(chaqueta)
        self.db.flush()
        hoy = date.today()

        def agregar_venta(producto, cantidad, monto, estado, fecha):
            pedido = Pedido(
                cliente_id=self.cliente.id,
                subtotal=monto,
                total=monto,
            )
            self.db.add(pedido)
            self.db.flush()
            self.db.add_all(
                [
                    PedidoItem(
                        pedido_id=pedido.id,
                        producto_id=producto.id,
                        nombre=producto.nombre,
                        precio=producto.precio,
                        cantidad=cantidad,
                    ),
                    Pago(
                        pedido_id=pedido.id,
                        monto=monto,
                        metodo="PSE",
                        estado=estado,
                        fecha=fecha,
                    ),
                ]
            )

        agregar_venta(self.producto, 2, 100000, "Aprobado", hoy)
        agregar_venta(chaqueta, 1, 80000, "Aprobado", hoy)
        agregar_venta(chaqueta, 8, 640000, "Pendiente", hoy)
        agregar_venta(
            self.producto,
            4,
            200000,
            "Aprobado",
            date(hoy.year - 1, hoy.month, 1),
        )
        self.db.commit()

        graficas = consultar_graficas_dashboard(self.db, hoy)

        self.assertEqual(len(graficas.ventas_por_mes), 12)
        venta_actual = next(
            mes for mes in graficas.ventas_por_mes
            if mes.anio == hoy.year and mes.mes == hoy.month
        )
        self.assertEqual(venta_actual.total, 180000)
        self.assertEqual(
            {
                categoria.categoria: categoria.unidades
                for categoria in graficas.unidades_por_categoria
            },
            {"Buzos": 2, "Chaquetas": 1},
        )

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
