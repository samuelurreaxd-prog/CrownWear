"""Schemas: validan lo que entra y lo que sale de la API."""
import unicodedata
from datetime import date
from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    ValidationInfo,
    field_validator,
    model_validator,
)

Categoria = Literal["Buzos", "Chaquetas"]
Estado = Literal["Activo", "Inactivo"]
EstadoPedido = Literal["Pendiente de pago", "Realizado", "En proceso", "Entrega"]
TipoDocumento = Literal["C.C", "T.I", "C.E", "Pasaporte", "NIT"]
PermisoCodigo = Literal["productos", "servicios", "ventas", "mensajes"]
MetodoPagoSimulado = Literal["Nequi", "Bancolombia", "Efecty", "PSE"]
MAX_PRODUCTOS_POR_PEDIDO = 99


def validar_numero_documento(numero: str) -> str:
    numero = numero.strip()
    if not 5 <= len(numero) <= 30:
        raise ValueError("El número de documento debe tener entre 5 y 30 caracteres")
    return numero


def validar_contrasena_nueva(
    password: str,
    confirmacion: str,
    nombre: str,
    apellido: str,
) -> None:
    reglas = (
        (any(unicodedata.category(c) in {"Lu", "Lt"} for c in password),
         "Debe contener al menos una letra mayúscula"),
        (any(unicodedata.category(c) == "Ll" for c in password),
         "Debe contener al menos una letra minúscula"),
        (any(unicodedata.category(c) == "Nd" for c in password),
         "Debe contener al menos un número"),
        (any(unicodedata.category(c)[0] in {"P", "S"} for c in password),
         "Debe contener al menos un carácter especial"),
        (len(password.encode("utf-8")) <= 72,
         "La contraseña supera el límite técnico de 72 bytes"),
        (unicodedata.normalize("NFKC", nombre).strip().lower()
         not in unicodedata.normalize("NFKC", password).lower(),
         "No debe incluir el nombre"),
        (unicodedata.normalize("NFKC", apellido).strip().lower()
         not in unicodedata.normalize("NFKC", password).lower(),
         "No debe incluir el apellido"),
        (password == confirmacion, "Las contraseñas no coinciden"),
    )
    errores = [mensaje for cumple, mensaje in reglas if not cumple]
    if errores:
        raise ValueError(". ".join(errores))


class RegistroIn(BaseModel):
    nombre: str = Field(min_length=2, max_length=60)
    apellido: str = Field(min_length=2, max_length=60)
    tipo_documento: TipoDocumento
    numero_documento: str = Field(min_length=5, max_length=30)
    correo: EmailStr
    password: str = Field(min_length=10, max_length=20)
    password_confirmacion: str = Field(max_length=20)

    @field_validator("numero_documento")
    @classmethod
    def validar_numero(cls, numero: str) -> str:
        return validar_numero_documento(numero)

    @model_validator(mode="after")
    def validar_password(self):
        validar_contrasena_nueva(
            self.password, self.password_confirmacion, self.nombre, self.apellido
        )
        return self


class PersonalIn(BaseModel):
    nombre: str = Field(min_length=2, max_length=60)
    apellido: str = Field(min_length=2, max_length=60)
    tipo_documento: TipoDocumento
    numero_documento: str = Field(min_length=5, max_length=30)
    correo: EmailStr
    password: str = Field(min_length=10, max_length=20)
    password_confirmacion: str = Field(max_length=20)
    rol: Literal["Administrador", "Empleado"]

    @field_validator("numero_documento")
    @classmethod
    def validar_numero(cls, numero: str) -> str:
        return validar_numero_documento(numero)

    @model_validator(mode="after")
    def validar_password(self):
        validar_contrasena_nueva(
            self.password, self.password_confirmacion, self.nombre, self.apellido
        )
        return self


class UsuarioUpdateIn(BaseModel):
    nombre: str = Field(min_length=2, max_length=60)
    apellido: str = Field(min_length=2, max_length=60)
    correo: EmailStr
    rol: Literal["Cliente", "Administrador", "Empleado"] | None = None
    password: str | None = Field(default=None, min_length=10, max_length=45)

    @field_validator("password")
    @classmethod
    def validar_longitud_password(cls, password: str | None) -> str | None:
        if password is not None and len(password.encode("utf-8")) > 72:
            raise ValueError("La contraseña no puede superar los 72 bytes")
        return password


class PerfilUpdateIn(BaseModel):
    nombre: str = Field(min_length=2, max_length=60)
    apellido: str = Field(min_length=2, max_length=60)
    correo: EmailStr
    password_actual: str | None = Field(default=None, min_length=1, max_length=45)
    password_nueva: str | None = Field(default=None, min_length=10, max_length=45)

    @model_validator(mode="after")
    def validar_cambio_password(self):
        if (self.password_actual is None) != (self.password_nueva is None):
            raise ValueError("Para cambiar la contraseña debes indicar la actual y la nueva")
        return self

    @field_validator("password_actual", "password_nueva")
    @classmethod
    def validar_longitud_password(cls, password: str | None) -> str | None:
        if password is not None and len(password.encode("utf-8")) > 72:
            raise ValueError("La contraseña no puede superar los 72 bytes")
        return password


class LoginIn(BaseModel):
    correo: EmailStr
    password: str = Field(min_length=6)


class PasswordResetRequestIn(BaseModel):
    correo: EmailStr


class PasswordResetConfirmIn(BaseModel):
    token: str = Field(min_length=32, max_length=128)
    password: str = Field(min_length=10, max_length=20)
    password_confirmacion: str = Field(min_length=10, max_length=20)


class ChatMessageIn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=2000)

    @field_validator("content")
    @classmethod
    def validar_contenido_no_vacio(cls, contenido: str) -> str:
        contenido = contenido.strip()
        if not contenido:
            raise ValueError("El mensaje no puede estar vacío")
        return contenido


class ChatRequestIn(BaseModel):
    messages: list[ChatMessageIn] = Field(min_length=1, max_length=20)

    @model_validator(mode="after")
    def validar_historial(self):
        if self.messages[-1].role != "user":
            raise ValueError("El último mensaje debe ser del usuario")
        if any(
            actual.role == anterior.role
            for anterior, actual in zip(self.messages, self.messages[1:])
        ):
            raise ValueError("Los mensajes deben alternar entre usuario y asistente")
        if sum(len(mensaje.content) for mensaje in self.messages) > 10000:
            raise ValueError("El historial supera el tamaño permitido")
        return self


class UsuarioOut(BaseModel):
    id: int
    nombre: str
    apellido: str
    tipo_documento: str = ""
    numero_documento: str = ""
    correo: str
    rol: str
    estado: str
    model_config = ConfigDict(from_attributes=True)


class UsuarioConPermisosOut(UsuarioOut):
    permisos: list[PermisoCodigo] = Field(default_factory=list)


class EmpleadoPermisosIn(BaseModel):
    permisos: list[PermisoCodigo] = Field(max_length=4)

    @field_validator("permisos")
    @classmethod
    def validar_permisos_unicos(
        cls, permisos: list[PermisoCodigo]
    ) -> list[PermisoCodigo]:
        if len(permisos) != len(set(permisos)):
            raise ValueError("No repitas permisos")
        return permisos


class ProductoIn(BaseModel):
    nombre: str = Field(min_length=2, max_length=100)
    categoria: Categoria
    marca: str = Field(min_length=1, max_length=100)
    descripcion: str = ""
    precio: int = Field(gt=0)
    stock: int = Field(ge=0)
    imagen: str = ""


class ProductoOut(ProductoIn):
    id: int
    estado: str
    model_config = ConfigDict(from_attributes=True)


class ServicioIn(BaseModel):
    nombre: str = Field(min_length=2, max_length=100)
    resumen: str = Field(min_length=5, max_length=300)
    descripcion: str = Field(min_length=5, max_length=5000)
    imagen: str = Field(default="", max_length=1000)


class ServicioOut(ServicioIn):
    id: int
    estado: Estado
    model_config = ConfigDict(from_attributes=True)


class EstadoIn(BaseModel):
    estado: Estado


class EstadoPedidoIn(BaseModel):
    estado: EstadoPedido


class ItemIn(BaseModel):
    producto_id: int = Field(gt=0)
    cantidad: int = Field(gt=0)


class PedidoIn(BaseModel):
    items: list[ItemIn] = Field(min_length=1)
    telefono: str = Field(min_length=7, max_length=30)
    direccion: str = Field(min_length=5, max_length=200)
    ciudad: str = Field(min_length=2, max_length=100)
    departamento: str = Field(min_length=2, max_length=100)

    @field_validator("telefono", "direccion", "ciudad", "departamento")
    @classmethod
    def validar_datos_entrega(cls, valor: str, info: ValidationInfo) -> str:
        valor = valor.strip()
        limites = {
            "telefono": (7, 30),
            "direccion": (5, 200),
            "ciudad": (2, 100),
            "departamento": (2, 100),
        }
        minimo, maximo = limites[info.field_name]
        if not minimo <= len(valor) <= maximo:
            raise ValueError(
                f"El dato de entrega debe tener entre {minimo} y {maximo} caracteres"
            )
        return valor

    @model_validator(mode="after")
    def validar_items_pedido(self):
        productos = [item.producto_id for item in self.items]
        if len(productos) != len(set(productos)):
            raise ValueError("No repitas productos en el pedido")
        if sum(item.cantidad for item in self.items) > MAX_PRODUCTOS_POR_PEDIDO:
            raise ValueError(
                "El máximo es de 99 productos en total por pedido. "
                "Para agregar más, realiza otro pedido."
            )
        return self


class ItemOut(BaseModel):
    producto_id: int | None = None
    nombre: str
    precio: int
    cantidad: int
    model_config = ConfigDict(from_attributes=True)


class ClienteResumenOut(BaseModel):
    id: int
    nombre: str
    apellido: str
    correo: str
    model_config = ConfigDict(from_attributes=True)


class PedidoOut(BaseModel):
    id: int
    cliente_id: int | None = None
    cliente: ClienteResumenOut | None = None
    fecha: date
    estado: str
    telefono: str
    direccion: str
    ciudad: str
    departamento: str
    subtotal: int
    envio: int
    total: int
    items: list[ItemOut]
    model_config = ConfigDict(from_attributes=True)


class TransaccionIn(BaseModel):
    pedido_id: int = Field(gt=0)
    metodo: MetodoPagoSimulado


class PagoOut(BaseModel):
    id: int
    pedido_id: int
    monto: int
    metodo: str
    estado: str
    fecha: date
    model_config = ConfigDict(from_attributes=True)


class TransaccionOut(BaseModel):
    id: int
    pago_id: int
    referencia: str
    proveedor: str
    estado: str
    detalle: str
    fecha: date
    pago: PagoOut
    cliente: ClienteResumenOut
    model_config = ConfigDict(from_attributes=True)


class VentaMensualOut(BaseModel):
    anio: int
    mes: int
    etiqueta: str
    total: int


class UnidadesCategoriaOut(BaseModel):
    categoria: Categoria
    unidades: int


class GraficasDashboardOut(BaseModel):
    ventas_por_mes: list[VentaMensualOut]
    unidades_por_categoria: list[UnidadesCategoriaOut]


class MensajeIn(BaseModel):
    nombre: str = Field(min_length=2, max_length=60)
    correo: EmailStr
    telefono: str = Field(min_length=7, max_length=30)
    asunto: str = Field(min_length=3, max_length=120)
    mensaje: str = Field(min_length=5, max_length=5000)


class MensajeOut(MensajeIn):
    id: int
    fecha: date
    model_config = ConfigDict(from_attributes=True)


class SolicitudServicioIn(BaseModel):
    servicio_id: int = Field(gt=0)
    telefono: str = Field(min_length=7, max_length=30)
    mensaje: str = Field(min_length=5, max_length=5000)

    @field_validator("telefono")
    @classmethod
    def validar_telefono(cls, telefono: str) -> str:
        telefono = telefono.strip()
        if not 7 <= len(telefono) <= 30:
            raise ValueError("El teléfono debe tener entre 7 y 30 caracteres")
        return telefono

    @field_validator("mensaje")
    @classmethod
    def validar_mensaje(cls, mensaje: str) -> str:
        mensaje = mensaje.strip()
        if not 5 <= len(mensaje) <= 5000:
            raise ValueError("El mensaje debe tener entre 5 y 5000 caracteres")
        return mensaje


class SolicitudServicioOut(BaseModel):
    id: int
    cliente_id: int
    nombre_cliente: str
    correo: str
    telefono: str
    servicio: str
    mensaje: str
    fecha: date
    estado: Literal["Pendiente", "En gestión", "Respondida", "Cerrada"]
    respuesta: str | None
    respondido_en: date | None
    model_config = ConfigDict(from_attributes=True)


class RespuestaSolicitudServicioIn(BaseModel):
    respuesta: str = Field(min_length=1, max_length=5000)

    @field_validator("respuesta")
    @classmethod
    def validar_respuesta_no_vacia(cls, respuesta: str) -> str:
        respuesta = respuesta.strip()
        if not respuesta:
            raise ValueError("La respuesta no puede estar vacía")
        return respuesta


class EstadoSolicitudServicioIn(BaseModel):
    estado: Literal["Pendiente", "En gestión", "Cerrada"]