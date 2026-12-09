import unittest

from sqlalchemy import create_engine, text

from migracion import (
    migrar_campos_comercio,
    migrar_campos_documento,
    migrar_campos_mensaje,
)


class MigracionMensajeTests(unittest.TestCase):
    def test_agrega_campos_sin_perder_mensajes_existentes_y_es_idempotente(self):
        engine = create_engine("sqlite:///:memory:")
        try:
            with engine.begin() as connection:
                connection.execute(text(
                    "CREATE TABLE mensajes ("
                    "id INTEGER PRIMARY KEY, nombre VARCHAR(60) NOT NULL, "
                    "correo VARCHAR(100) NOT NULL, mensaje TEXT NOT NULL, fecha DATE)"
                ))
                connection.execute(text(
                    "INSERT INTO mensajes (id, nombre, correo, mensaje) "
                    "VALUES (1, 'Ana', 'ana@example.com', 'Consulta guardada')"
                ))

            self.assertTrue(migrar_campos_mensaje(engine))
            self.assertTrue(migrar_campos_mensaje(engine))
            with engine.connect() as connection:
                mensaje = connection.execute(text(
                    "SELECT nombre, mensaje, telefono, asunto FROM mensajes WHERE id = 1"
                )).one()

            self.assertEqual(mensaje.nombre, "Ana")
            self.assertEqual(mensaje.mensaje, "Consulta guardada")
            self.assertEqual(mensaje.telefono, "")
            self.assertEqual(mensaje.asunto, "")
        finally:
            engine.dispose()

    def test_agrega_datos_documento_a_cuentas_existentes_sin_perder_datos(self):
        engine = create_engine("sqlite:///:memory:")
        try:
            with engine.begin() as connection:
                for tabla in ("clientes", "administradores", "empleados"):
                    connection.execute(text(
                        f"CREATE TABLE {tabla} ("
                        "id INTEGER PRIMARY KEY, nombre VARCHAR(60) NOT NULL)"
                    ))
                    connection.execute(text(
                        f"INSERT INTO {tabla} (id, nombre) VALUES (1, 'Ana')"
                    ))

            self.assertTrue(migrar_campos_documento(engine))
            self.assertTrue(migrar_campos_documento(engine))
            with engine.connect() as connection:
                for tabla in ("clientes", "administradores", "empleados"):
                    usuario = connection.execute(text(
                        f"SELECT nombre, tipo_documento, numero_documento "
                        f"FROM {tabla} WHERE id = 1"
                    )).one()
                    self.assertEqual(usuario.nombre, "Ana")
                    self.assertEqual(usuario.tipo_documento, "")
                    self.assertEqual(usuario.numero_documento, "")
        finally:
            engine.dispose()

    def test_agrega_datos_comerciales_sin_perder_pedidos_y_es_idempotente(self):
        engine = create_engine("sqlite:///:memory:")
        try:
            with engine.begin() as connection:
                connection.execute(text(
                    "CREATE TABLE pedidos ("
                    "id INTEGER PRIMARY KEY, cliente_id INTEGER, estado VARCHAR(30))"
                ))
                connection.execute(text(
                    "INSERT INTO pedidos (id, cliente_id, estado) "
                    "VALUES (1, 7, 'Realizado')"
                ))
                connection.execute(text(
                    "CREATE TABLE pedido_items ("
                    "id INTEGER PRIMARY KEY, pedido_id INTEGER, nombre VARCHAR(100))"
                ))
                connection.execute(text(
                    "INSERT INTO pedido_items (id, pedido_id, nombre) "
                    "VALUES (1, 1, 'Buzo')"
                ))

            self.assertTrue(migrar_campos_comercio(engine))
            self.assertTrue(migrar_campos_comercio(engine))
            with engine.connect() as connection:
                pedido = connection.execute(text(
                    "SELECT cliente_id, estado, telefono, subtotal, total "
                    "FROM pedidos WHERE id = 1"
                )).one()
                item = connection.execute(text(
                    "SELECT pedido_id, nombre, producto_id "
                    "FROM pedido_items WHERE id = 1"
                )).one()

            self.assertEqual(pedido.cliente_id, 7)
            self.assertEqual(pedido.estado, "Realizado")
            self.assertEqual(pedido.telefono, "")
            self.assertEqual(pedido.subtotal, 0)
            self.assertEqual(pedido.total, 0)
            self.assertEqual(item.pedido_id, 1)
            self.assertEqual(item.nombre, "Buzo")
            self.assertIsNone(item.producto_id)
        finally:
            engine.dispose()


if __name__ == "__main__":
    unittest.main()
