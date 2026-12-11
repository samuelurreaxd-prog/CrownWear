from datetime import date
from typing import ClassVar

from sqlalchemy import Date, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base


class PerfilMixin:
    id: Mapped[int] = mapped_column(primary_key=True)
    nombre: Mapped[str] = mapped_column(String(60))
    apellido: Mapped[str] = mapped_column(String(60))
    tipo_documento: Mapped[str] = mapped_column(
        String(10), default="", server_default=""
    )
    numero_documento: Mapped[str] = mapped_column(
        String(30), default="", server_default=""
    )
    correo: Mapped[str] = mapped_column(String(100), unique=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    estado: Mapped[str] = mapped_column(String(10), default="Activo")


class Cliente(PerfilMixin, Base):
    __tablename__ = "clientes"
    rol: ClassVar[str] = "Cliente"


class Administrador(PerfilMixin, Base):
    __tablename__ = "administradores"
    rol: ClassVar[str] = "Administrador"


class Empleado(PerfilMixin, Base):
    __tablename__ = "empleados"
    rol: ClassVar[str] = "Empleado"


class Permiso(Base):
    __tablename__ = "permisos"

    id: Mapped[int] = mapped_column(primary_key=True)
    codigo: Mapped[str] = mapped_column(String(30), unique=True)
    nombre: Mapped[str] = mapped_column(String(80))


class EmpleadoPermiso(Base):
    __tablename__ = "empleados_permisos"
    __table_args__ = (
        UniqueConstraint("empleado_id", "permiso_id", name="uq_empleado_permiso"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    empleado_id: Mapped[int] = mapped_column(ForeignKey("empleados.id", ondelete="CASCADE"))
    permiso_id: Mapped[int] = mapped_column(ForeignKey("permisos.id", ondelete="CASCADE"))


class Producto(Base):
    __tablename__ = "productos"

    id: Mapped[int] = mapped_column(primary_key=True)
    nombre: Mapped[str] = mapped_column(String(100))
    categoria: Mapped[str] = mapped_column(String(20))
    marca: Mapped[str] = mapped_column(String(100), default="Sin marca", server_default="Sin marca")
    descripcion: Mapped[str] = mapped_column(Text, default="")
    precio: Mapped[int] = mapped_column(Integer)
    stock: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    estado: Mapped[str] = mapped_column(String(10), default="Activo")
    imagen: Mapped[str] = mapped_column(Text, default="")


class Servicio(Base):
    __tablename__ = "servicios"

    id: Mapped[int] = mapped_column(primary_key=True)
    nombre: Mapped[str] = mapped_column(String(100), unique=True)
    resumen: Mapped[str] = mapped_column(String(300))
    descripcion: Mapped[str] = mapped_column(Text)
    imagen: Mapped[str] = mapped_column(Text, default="")
    estado: Mapped[str] = mapped_column(String(10), default="Activo")


class Direccion(Base):
    __tablename__ = "direcciones"

    id: Mapped[int] = mapped_column(primary_key=True)
    cliente_id: Mapped[int] = mapped_column(ForeignKey("clientes.id"), index=True)
    telefono: Mapped[str] = mapped_column(String(30))
    direccion: Mapped[str] = mapped_column(String(200))
    ciudad: Mapped[str] = mapped_column(String(100))
    departamento: Mapped[str] = mapped_column(String(100))


class Pedido(Base):
    __tablename__ = "pedidos"

    id: Mapped[int] = mapped_column(primary_key=True)
    cliente_id: Mapped[int] = mapped_column(ForeignKey("clientes.id"))
    fecha: Mapped[date] = mapped_column(Date, default=date.today)
    estado: Mapped[str] = mapped_column(String(30), default="Pendiente de pago")
    telefono: Mapped[str] = mapped_column(String(30), default="", server_default="")
    direccion: Mapped[str] = mapped_column(String(200), default="", server_default="")
    ciudad: Mapped[str] = mapped_column(String(100), default="", server_default="")
    departamento: Mapped[str] = mapped_column(
        String(100), default="", server_default=""
    )
    subtotal: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    envio: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    total: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    cliente: Mapped["Cliente"] = relationship()
    items: Mapped[list["PedidoItem"]] = relationship(cascade="all, delete-orphan")
    pagos: Mapped[list["Pago"]] = relationship(
        back_populates="pedido", cascade="all, delete-orphan"
    )


class PedidoItem(Base):
    __tablename__ = "pedido_items"

    id: Mapped[int] = mapped_column(primary_key=True)
    pedido_id: Mapped[int] = mapped_column(ForeignKey("pedidos.id", ondelete="CASCADE"))
    producto_id: Mapped[int | None] = mapped_column(
        ForeignKey("productos.id"), nullable=True
    )
    nombre: Mapped[str] = mapped_column(String(100))
    precio: Mapped[int] = mapped_column(Integer)
    cantidad: Mapped[int] = mapped_column(Integer)


class Pago(Base):
    __tablename__ = "pagos"

    id: Mapped[int] = mapped_column(primary_key=True)
    pedido_id: Mapped[int] = mapped_column(
        ForeignKey("pedidos.id", ondelete="CASCADE"), index=True
    )
    monto: Mapped[int] = mapped_column(Integer)
    metodo: Mapped[str] = mapped_column(String(40))
    estado: Mapped[str] = mapped_column(String(20))
    fecha: Mapped[date] = mapped_column(Date, default=date.today)
    pedido: Mapped[Pedido] = relationship(back_populates="pagos")
    transacciones: Mapped[list["Transaccion"]] = relationship(
        back_populates="pago", cascade="all, delete-orphan"
    )


class Transaccion(Base):
    __tablename__ = "transacciones"

    id: Mapped[int] = mapped_column(primary_key=True)
    pago_id: Mapped[int] = mapped_column(
        ForeignKey("pagos.id", ondelete="CASCADE"), index=True
    )
    referencia: Mapped[str] = mapped_column(String(40), unique=True)
    proveedor: Mapped[str] = mapped_column(String(30))
    estado: Mapped[str] = mapped_column(String(20))
    detalle: Mapped[str] = mapped_column(Text)
    fecha: Mapped[date] = mapped_column(Date, default=date.today)
    pago: Mapped[Pago] = relationship(back_populates="transacciones")

    @property
    def cliente(self) -> Cliente:
        return self.pago.pedido.cliente


class Mensaje(Base):
    __tablename__ = "mensajes"

    id: Mapped[int] = mapped_column(primary_key=True)
    nombre: Mapped[str] = mapped_column(String(60))
    correo: Mapped[str] = mapped_column(String(100))
    telefono: Mapped[str] = mapped_column(
        String(30), default="", server_default=""
    )
    asunto: Mapped[str] = mapped_column(
        String(120), default="", server_default=""
    )
    mensaje: Mapped[str] = mapped_column(Text)
    fecha: Mapped[date] = mapped_column(Date, default=date.today)


class SolicitudServicio(Base):
    __tablename__ = "solicitudes_servicio"

    id: Mapped[int] = mapped_column(primary_key=True)
    cliente_id: Mapped[int] = mapped_column(ForeignKey("clientes.id"), index=True)
    nombre_cliente: Mapped[str] = mapped_column(String(120))
    correo: Mapped[str] = mapped_column(String(100))
    telefono: Mapped[str] = mapped_column(String(30))
    servicio: Mapped[str] = mapped_column(String(20))
    mensaje: Mapped[str] = mapped_column(Text)
    fecha: Mapped[date] = mapped_column(Date, default=date.today)
    estado: Mapped[str] = mapped_column(
        String(20), default="Pendiente", server_default="Pendiente"
    )
    respuesta: Mapped[str | None] = mapped_column(Text, nullable=True)
    respondido_en: Mapped[date | None] = mapped_column(Date, nullable=True)


class PasswordResetToken(Base):
    __tablename__ = "password_reset_tokens"

    id: Mapped[int] = mapped_column(primary_key=True)
    usuario_rol: Mapped[str] = mapped_column(String(20), index=True)
    usuario_id: Mapped[int] = mapped_column(Integer, index=True)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    expira_en: Mapped[int] = mapped_column(Integer, index=True)
