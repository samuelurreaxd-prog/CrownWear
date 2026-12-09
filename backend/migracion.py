from sqlalchemy import inspect, text

ROLES = (("Cliente", "clientes"), ("Administrador", "administradores"), ("Empleado", "empleados"))


def migrar_campos_producto(engine):
    """Agrega marca y stock a productos existentes sin perder sus datos."""
    tablas = set(inspect(engine).get_table_names())
    if "productos" not in tablas:
        return False

    columnas = {c["name"] for c in inspect(engine).get_columns("productos")}
    with engine.begin() as con:
        if "marca" not in columnas:
            con.execute(text(
                "ALTER TABLE productos ADD COLUMN marca VARCHAR(100) "
                "NOT NULL DEFAULT 'Sin marca'"
            ))
        if "stock" not in columnas:
            con.execute(text(
                "ALTER TABLE productos ADD COLUMN stock INTEGER NOT NULL DEFAULT 0"
            ))
    return True


def migrar_campos_mensaje(engine):
    """Agrega teléfono y asunto a mensajes existentes sin perder sus datos."""
    tablas = set(inspect(engine).get_table_names())
    if "mensajes" not in tablas:
        return False

    columnas = {c["name"] for c in inspect(engine).get_columns("mensajes")}
    with engine.begin() as con:
        if "telefono" not in columnas:
            con.execute(text(
                "ALTER TABLE mensajes ADD COLUMN telefono VARCHAR(30) "
                "NOT NULL DEFAULT ''"
            ))
        if "asunto" not in columnas:
            con.execute(text(
                "ALTER TABLE mensajes ADD COLUMN asunto VARCHAR(120) "
                "NOT NULL DEFAULT ''"
            ))
    return True


def migrar_campos_documento(engine):
    """Agrega los datos de documento a las cuentas ya existentes."""
    tablas = set(inspect(engine).get_table_names())
    with engine.begin() as con:
        for tabla in ("clientes", "administradores", "empleados"):
            if tabla not in tablas:
                continue
            columnas = {c["name"] for c in inspect(con).get_columns(tabla)}
            if "tipo_documento" not in columnas:
                con.execute(text(
                    f"ALTER TABLE {tabla} ADD COLUMN tipo_documento "
                    "VARCHAR(10) NOT NULL DEFAULT ''"
                ))
            if "numero_documento" not in columnas:
                con.execute(text(
                    f"ALTER TABLE {tabla} ADD COLUMN numero_documento "
                    "VARCHAR(30) NOT NULL DEFAULT ''"
                ))
    return True


def migrar_campos_comercio(engine):
    """Añade totales, entrega y vínculo de producto a pedidos existentes."""
    tablas = set(inspect(engine).get_table_names())
    with engine.begin() as con:
        if "pedidos" in tablas:
            columnas = {c["name"] for c in inspect(con).get_columns("pedidos")}
            campos = {
                "telefono": "VARCHAR(30) NOT NULL DEFAULT ''",
                "direccion": "VARCHAR(200) NOT NULL DEFAULT ''",
                "ciudad": "VARCHAR(100) NOT NULL DEFAULT ''",
                "departamento": "VARCHAR(100) NOT NULL DEFAULT ''",
                "subtotal": "INTEGER NOT NULL DEFAULT 0",
                "envio": "INTEGER NOT NULL DEFAULT 0",
                "total": "INTEGER NOT NULL DEFAULT 0",
            }
            for campo, tipo in campos.items():
                if campo not in columnas:
                    con.execute(text(f"ALTER TABLE pedidos ADD COLUMN {campo} {tipo}"))

        if "pedido_items" in tablas:
            columnas = {c["name"] for c in inspect(con).get_columns("pedido_items")}
            if "producto_id" not in columnas:
                con.execute(
                    text("ALTER TABLE pedido_items ADD COLUMN producto_id INTEGER")
                )
    return True


def migrar_desde_usuarios(engine):
    """Pasa las cuentas de la tabla antigua `usuarios` a clientes, administradores y empleados.

    Se ejecuta una sola vez: al terminar, `usuarios` se renombra a `usuarios_respaldo`
    (no se borra nada). Las tablas por rol quedan solo con su propio id.
    """
    tablas = set(inspect(engine).get_table_names())
    if "usuarios" not in tablas:
        return False
    postgres = engine.dialect.name == "postgresql"

    with engine.begin() as con:
        for rol, tabla in ROLES:
            columnas = {c["name"] for c in inspect(con).get_columns(tabla)}
            if "password_hash" not in columnas:
                con.execute(text(f"ALTER TABLE {tabla} ADD COLUMN password_hash VARCHAR(255)"))
            con.execute(text(
                f"UPDATE {tabla} SET password_hash = "
                f"(SELECT u.password_hash FROM usuarios u WHERE u.correo = {tabla}.correo) "
                f"WHERE password_hash IS NULL"))
            if "usuario_id" in columnas:
                con.execute(text(f"ALTER TABLE {tabla} DROP COLUMN usuario_id"))
            con.execute(text(
                f"INSERT INTO {tabla} (nombre, apellido, correo, password_hash, estado) "
                f"SELECT u.nombre, u.apellido, u.correo, u.password_hash, u.estado FROM usuarios u "
                f"WHERE u.rol = :rol AND NOT EXISTS (SELECT 1 FROM {tabla} x WHERE x.correo = u.correo) "
                f"ORDER BY u.id"), {"rol": rol})
            if postgres:
                con.execute(text(f"ALTER TABLE {tabla} ALTER COLUMN password_hash SET NOT NULL"))

        if "pedidos" in tablas:
            columnas = {c["name"] for c in inspect(con).get_columns("pedidos")}
            if "usuario_id" in columnas and "cliente_id" not in columnas:
                con.execute(text("ALTER TABLE pedidos ADD COLUMN cliente_id INTEGER"))
                con.execute(text(
                    "UPDATE pedidos SET cliente_id = (SELECT c.id FROM clientes c "
                    "JOIN usuarios u ON u.correo = c.correo WHERE u.id = pedidos.usuario_id)"))
                con.execute(text("ALTER TABLE pedidos DROP COLUMN usuario_id"))
                if postgres:
                    con.execute(text(
                        "ALTER TABLE pedidos ADD CONSTRAINT pedidos_cliente_id_fkey "
                        "FOREIGN KEY (cliente_id) REFERENCES clientes (id)"))

        if "usuarios_respaldo" not in tablas:
            con.execute(text("ALTER TABLE usuarios RENAME TO usuarios_respaldo"))
    return True
