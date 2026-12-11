import hashlib
import logging
import os
import secrets
import smtplib
import time
from contextlib import asynccontextmanager
from datetime import date
from typing import Literal

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import delete, func, select, update
from sqlalchemy.orm import Session, selectinload

from chatbot import (
    ChatbotConfigurationError,
    ChatbotProviderError,
    generar_respuesta,
)
from email_service import (
    construir_enlace_restablecimiento,
    enviar_correo_recuperacion,
    enviar_correo_respuesta_servicio,
    obtener_configuracion_correo,
)
from database import Base, SessionLocal, engine, get_db
from usuarios.models.models import (
    Administrador, Cliente, Direccion, Empleado, EmpleadoPermiso, Mensaje,
    Pago, PasswordResetToken, Pedido, PedidoItem, Permiso, Producto, Servicio,
    SolicitudServicio, Transaccion,
)
from usuarios.schemas.schemas import (
    ChatRequestIn, EmpleadoPermisosIn, EstadoIn, EstadoPedidoIn,
    GraficasDashboardOut,
    EstadoSolicitudServicioIn, LoginIn, MensajeIn, MensajeOut, PedidoIn,
    PedidoOut, PasswordResetConfirmIn, PasswordResetRequestIn, PerfilUpdateIn,
    PersonalIn, ProductoIn, ProductoOut, RegistroIn,
    RespuestaSolicitudServicioIn, ServicioIn, ServicioOut, SolicitudServicioIn,
    SolicitudServicioOut, TransaccionIn, TransaccionOut, UsuarioConPermisosOut,
    UsuarioOut, UsuarioUpdateIn, validar_contrasena_nueva,
)
from migracion import (
    migrar_campos_comercio, migrar_campos_documento, migrar_campos_mensaje,
    migrar_campos_producto, migrar_desde_usuarios,
)
from security import crear_hash, verificar_password

MODELOS = {"Cliente": Cliente, "Administrador": Administrador, "Empleado": Empleado}
Persona = Cliente | Administrador | Empleado
logger = logging.getLogger(__name__)
PERMISOS_DISPONIBLES = {
    "productos": "Gestionar productos",
    "servicios": "Gestionar servicios y solicitudes",
    "ventas": "Gestionar pedidos y transacciones",
    "mensajes": "Gestionar mensajes de contacto",
}
SERVICIOS_INICIALES = (
    (
        "Estampados",
        "Personaliza tus prendas con diseños que expresen tu estilo.",
        "Cuéntanos qué diseño, texto o idea quieres llevar a tu prenda. "
        "Nuestro equipo revisará los detalles y se pondrá en contacto contigo.",
        "servicio1",
    ),
    (
        "Cosido",
        "Solicita un trabajo de costura personalizado para tu prenda.",
        "Describe el ajuste, reparación o detalle de costura que necesitas. "
        "Nuestro equipo revisará tu solicitud y te contactará.",
        "servicio2",
    ),
)
ETIQUETAS_MESES = (
    "ene", "feb", "mar", "abr", "may", "jun",
    "jul", "ago", "sep", "oct", "nov", "dic",
)


def cuentas_asignadas():
    variables = (
        "ADMIN_CORREO",
        "ADMIN_PASSWORD",
        "EMPLEADO_CORREO",
        "EMPLEADO_PASSWORD",
    )
    valores = {nombre: os.getenv(nombre) for nombre in variables}
    faltantes = [
        nombre for nombre, valor in valores.items()
        if valor is None or not valor.strip()
    ]
    if faltantes:
        raise RuntimeError(
            "Configura estas variables de entorno antes de iniciar el backend: "
            + ", ".join(faltantes)
        )
    contrasenas_largas = [
        nombre
        for nombre in ("ADMIN_PASSWORD", "EMPLEADO_PASSWORD")
        if len(valores[nombre].encode("utf-8")) > 72
    ]
    if contrasenas_largas:
        raise RuntimeError(
            "Estas contraseñas exceden el límite de 72 bytes de bcrypt: "
            + ", ".join(contrasenas_largas)
        )

    return [
        ("Samuel", "Urrea", valores["ADMIN_CORREO"],
         valores["ADMIN_PASSWORD"], "Administrador"),
        ("Laura", "Gómez", valores["EMPLEADO_CORREO"],
         valores["EMPLEADO_PASSWORD"], "Empleado"),
    ]


def buscar_por_correo(db: Session, correo: str):

    for modelo in MODELOS.values():
        persona = db.scalar(select(modelo).where(modelo.correo == correo))
        if persona is not None:
            return persona
    return None


@asynccontextmanager
async def lifespan(app: FastAPI):
    cuentas = cuentas_asignadas()
    Base.metadata.create_all(bind=engine)
    migrar_campos_comercio(engine)
    migrar_campos_producto(engine)
    migrar_campos_mensaje(engine)
    migrar_desde_usuarios(engine)
    migrar_campos_documento(engine)
    with SessionLocal() as db:
        for codigo, nombre in PERMISOS_DISPONIBLES.items():
            if db.scalar(select(Permiso.id).where(Permiso.codigo == codigo)) is None:
                db.add(Permiso(codigo=codigo, nombre=nombre))
        if db.scalar(select(Servicio.id).limit(1)) is None:
            db.add_all(
                Servicio(
                    nombre=nombre,
                    resumen=resumen,
                    descripcion=descripcion,
                    imagen=imagen,
                )
                for nombre, resumen, descripcion, imagen in SERVICIOS_INICIALES
            )
        for nombre, apellido, correo, password, rol in cuentas:
            correo = correo.lower()
            existente = buscar_por_correo(db, correo)
            if existente is not None and existente.rol != rol:
                print(f"[CrownWear] Aviso: {correo} ya existe como {existente.rol}; no se creó como {rol}")
                continue
            if existente is None:
                db.add(MODELOS[rol](nombre=nombre, apellido=apellido, correo=correo,
                password_hash=crear_hash(password)))
            else:
                existente.estado = "Activo"
                if not verificar_password(password, existente.password_hash):
                    existente.password_hash = crear_hash(password)
            print(f"[CrownWear] Cuenta lista -> {rol}: {correo}")
        db.commit()
    yield


app = FastAPI(title="API CrownWear", lifespan=lifespan)

origenes_frontend = {
    "https://crownwear2.onrender.com",
    *(
        origen.strip()
        for variable in ("FRONTEND_ORIGINS", "CORS_ORIGINS")
        for origen in os.getenv(variable, "").split(",")
        if origen.strip()
    ),
}

app.add_middleware(
    CORSMiddleware,
    allow_origins=sorted(origenes_frontend),
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1)(:\d+)?",
    allow_methods=["*"],
    allow_headers=["*"],
)


def usuario_actual(x_usuario_id: int = Header(), x_rol: str = Header(),
    db: Session = Depends(get_db)) -> Persona:

    modelo = MODELOS.get(x_rol)
    persona = db.get(modelo, x_usuario_id) if modelo else None
    if persona is None or persona.estado != "Activo":
        raise HTTPException(status_code=401, detail="Sesión no válida")
    return persona


def solo(*roles: str):

    def verificar(usuario: Persona = Depends(usuario_actual)) -> Persona:
        if usuario.rol not in roles:
            raise HTTPException(status_code=403, detail="No tienes permiso para esta acción")
        return usuario
    return verificar


def permisos_usuario(db: Session, usuario: Persona) -> list[str]:
    if usuario.rol == "Administrador":
        return list(PERMISOS_DISPONIBLES)
    if usuario.rol != "Empleado":
        return []
    return list(
        db.scalars(
            select(Permiso.codigo)
            .join(EmpleadoPermiso, EmpleadoPermiso.permiso_id == Permiso.id)
            .where(EmpleadoPermiso.empleado_id == usuario.id)
            .order_by(Permiso.codigo)
        ).all()
    )


def verificar_permiso(db: Session, usuario: Persona, codigo: str) -> None:
    if codigo not in permisos_usuario(db, usuario):
        raise HTTPException(
            status_code=403,
            detail="Tu cuenta no tiene permiso para gestionar esta sección.",
        )


def requiere_permiso(codigo: str):
    def verificar(
        usuario: Persona = Depends(usuario_actual),
        db: Session = Depends(get_db),
    ) -> Persona:
        verificar_permiso(db, usuario, codigo)
        return usuario

    return verificar


def buscar(db: Session, modelo, id: int, nombre: str):
    objeto = db.get(modelo, id)
    if objeto is None:
        raise HTTPException(status_code=404, detail=f"{nombre} no encontrado")
    return objeto



@app.post("/registro", response_model=UsuarioOut, status_code=201)
def registrar(data: RegistroIn, db: Session = Depends(get_db)):
    if buscar_por_correo(db, data.correo.lower()):
        raise HTTPException(status_code=400, detail="El correo ya está registrado")
    cliente = Cliente(
        nombre=data.nombre,
        apellido=data.apellido,
        tipo_documento=data.tipo_documento,
        numero_documento=data.numero_documento,
        correo=data.correo.lower(),
        password_hash=crear_hash(data.password),
    )

    db.add(cliente)
    db.commit()
    db.refresh(cliente)
    return cliente


@app.post("/login", response_model=UsuarioOut)
def login(data: LoginIn, db: Session = Depends(get_db)):
    usuario = buscar_por_correo(db, data.correo.lower())
    if usuario is None or not verificar_password(data.password, usuario.password_hash):
        raise HTTPException(status_code=401, detail="Correo o contraseña incorrectos")
    if usuario.estado != "Activo":
        raise HTTPException(status_code=403, detail="Usuario inactivo")
    return usuario


@app.post("/recuperar-password")
def solicitar_recuperacion(
    data: PasswordResetRequestIn, db: Session = Depends(get_db)
):
    respuesta = {
        "message": "Si el correo está registrado, recibirás instrucciones para restablecer tu contraseña."
    }
    usuario = buscar_por_correo(db, data.correo.lower())
    if usuario is None or usuario.estado != "Activo":
        return respuesta

    try:
        config = obtener_configuracion_correo()
    except RuntimeError as error:
        logger.exception("La configuración del correo de recuperación no es válida")
        raise HTTPException(
            status_code=503,
            detail="El servicio de correo no está configurado correctamente.",
        ) from error

    token = secrets.token_urlsafe(32)
    registro = PasswordResetToken(
        usuario_rol=usuario.rol,
        usuario_id=usuario.id,
        token_hash=hashlib.sha256(token.encode("utf-8")).hexdigest(),
        expira_en=int(time.time()) + 30 * 60,
    )
    db.execute(
        delete(PasswordResetToken).where(
            PasswordResetToken.usuario_rol == usuario.rol,
            PasswordResetToken.usuario_id == usuario.id,
        )
    )
    db.add(registro)
    db.commit()

    enlace = construir_enlace_restablecimiento(token, config)
    try:
        enviar_correo_recuperacion(usuario.correo, usuario.nombre, enlace, config)
    except (OSError, RuntimeError, smtplib.SMTPException, ValueError) as error:
        logger.exception("No se pudo enviar el correo de recuperación")
        db.delete(registro)
        db.commit()
        raise HTTPException(
            status_code=503,
            detail="No se pudo enviar el correo de recuperación. Intenta de nuevo más tarde.",
        ) from error

    return respuesta


@app.post("/restablecer-password")
def restablecer_contrasena(
    data: PasswordResetConfirmIn, db: Session = Depends(get_db)
):
    token_hash = hashlib.sha256(data.token.encode("utf-8")).hexdigest()
    registro = db.scalar(
        select(PasswordResetToken).where(
            PasswordResetToken.token_hash == token_hash,
            PasswordResetToken.expira_en > int(time.time()),
        )
    )
    if registro is None:
        raise HTTPException(
            status_code=400,
            detail="El enlace de recuperación no es válido o ya venció.",
        )

    modelo = MODELOS.get(registro.usuario_rol)
    usuario = db.get(modelo, registro.usuario_id) if modelo else None
    if usuario is None or usuario.estado != "Activo":
        db.delete(registro)
        db.commit()
        raise HTTPException(
            status_code=400,
            detail="El enlace de recuperación no es válido o ya venció.",
        )

    try:
        validar_contrasena_nueva(
            data.password,
            data.password_confirmacion,
            usuario.nombre,
            usuario.apellido,
        )
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error

    usuario.password_hash = crear_hash(data.password)
    db.execute(
        delete(PasswordResetToken).where(
            PasswordResetToken.usuario_rol == registro.usuario_rol,
            PasswordResetToken.usuario_id == registro.usuario_id,
        )
    )
    db.commit()
    return {"message": "La contraseña se restableció correctamente."}


@app.post("/chatbot")
def conversar_con_asistente(
    data: ChatRequestIn,
    _: Persona = Depends(solo("Cliente", "Empleado", "Administrador")),
):
    try:
        return {"reply": generar_respuesta([
            mensaje.model_dump() for mensaje in data.messages
        ])}
    except ChatbotConfigurationError as error:
        logger.error("El asistente no está configurado: %s", error)
        raise HTTPException(
            status_code=503,
            detail="El asistente no está configurado en este momento.",
        ) from error
    except ChatbotProviderError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error


@app.put("/perfil", response_model=UsuarioOut)
def actualizar_perfil(
    data: PerfilUpdateIn,
    db: Session = Depends(get_db),
    usuario: Persona = Depends(usuario_actual),
):
    correo = data.correo.lower()
    existente = buscar_por_correo(db, correo)
    if existente is not None and (
        existente.rol != usuario.rol or existente.id != usuario.id
    ):
        raise HTTPException(status_code=400, detail="El correo ya está registrado")

    if data.password_nueva is not None:
        if data.password_actual is None or not verificar_password(
            data.password_actual, usuario.password_hash
        ):
            raise HTTPException(status_code=400, detail="La contraseña actual es incorrecta")
        usuario.password_hash = crear_hash(data.password_nueva)

    usuario.nombre = data.nombre
    usuario.apellido = data.apellido
    usuario.correo = correo
    db.commit()
    db.refresh(usuario)
    return usuario


@app.get("/productos", response_model=list[ProductoOut])
def ver_productos(categoria: str | None = None, solo_activos: bool = False,
    db: Session = Depends(get_db)):
    consulta = select(Producto)
    if categoria:
        consulta = consulta.where(Producto.categoria.ilike(categoria.strip()))
    if solo_activos:
        consulta = consulta.where(Producto.estado == "Activo")
    return db.scalars(consulta.order_by(Producto.id)).all()


@app.get("/productos/{producto_id}", response_model=ProductoOut)
def ver_producto(producto_id: int, db: Session = Depends(get_db)):
    return buscar(db, Producto, producto_id, "Producto")


@app.post("/productos", response_model=ProductoOut, status_code=201)
def crear_producto(data: ProductoIn, db: Session = Depends(get_db),
    _: Persona = Depends(requiere_permiso("productos"))):
    producto = Producto(**data.model_dump(), estado="Activo")

    db.add(producto)
    db.commit()
    db.refresh(producto)

    return producto


@app.put("/productos/{producto_id}", response_model=ProductoOut)
def actualizar_producto(producto_id: int, data: ProductoIn, db: Session = Depends(get_db),
    _: Persona = Depends(requiere_permiso("productos"))):
    producto = buscar(db, Producto, producto_id, "Producto")
    for campo, valor in data.model_dump().items():
        setattr(producto, campo, valor)

    db.commit()
    db.refresh(producto)

    return producto


@app.patch("/productos/{producto_id}/estado", response_model=ProductoOut)
def cambiar_estado_producto(producto_id: int, data: EstadoIn, db: Session = Depends(get_db),
    _: Persona = Depends(requiere_permiso("productos"))):
    producto = buscar(db, Producto, producto_id, "Producto")
    producto.estado = data.estado

    db.commit()
    db.refresh(producto)

    return producto


@app.delete("/productos/{producto_id}")
def borrar_producto(producto_id: int, db: Session = Depends(get_db),
    _: Persona = Depends(requiere_permiso("productos"))):

    db.delete(buscar(db, Producto, producto_id, "Producto"))
    db.commit()

    return {"message": "Producto borrado exitosamente"}


@app.get("/servicios", response_model=list[ServicioOut])
def ver_servicios(solo_activos: bool = True, db: Session = Depends(get_db)):
    consulta = select(Servicio)
    if solo_activos:
        consulta = consulta.where(Servicio.estado == "Activo")
    return db.scalars(consulta.order_by(Servicio.id)).all()


@app.get("/servicios/{servicio_id}", response_model=ServicioOut)
def ver_servicio(servicio_id: int, db: Session = Depends(get_db)):
    servicio = buscar(db, Servicio, servicio_id, "Servicio")
    if servicio.estado != "Activo":
        raise HTTPException(status_code=404, detail="Servicio no encontrado")
    return servicio


@app.post("/servicios", response_model=ServicioOut, status_code=201)
def crear_servicio(
    data: ServicioIn,
    db: Session = Depends(get_db),
    _: Persona = Depends(requiere_permiso("servicios")),
):
    existente = db.scalar(
        select(Servicio.id).where(func.lower(Servicio.nombre) == data.nombre.lower())
    )
    if existente is not None:
        raise HTTPException(status_code=409, detail="Ya existe un servicio con ese nombre.")
    servicio = Servicio(**data.model_dump(), estado="Activo")
    db.add(servicio)
    db.commit()
    db.refresh(servicio)
    return servicio


@app.put("/servicios/{servicio_id}", response_model=ServicioOut)
def actualizar_servicio(
    servicio_id: int,
    data: ServicioIn,
    db: Session = Depends(get_db),
    _: Persona = Depends(requiere_permiso("servicios")),
):
    servicio = buscar(db, Servicio, servicio_id, "Servicio")
    existente = db.scalar(
        select(Servicio.id).where(
            func.lower(Servicio.nombre) == data.nombre.lower(),
            Servicio.id != servicio_id,
        )
    )
    if existente is not None:
        raise HTTPException(status_code=409, detail="Ya existe un servicio con ese nombre.")
    for campo, valor in data.model_dump().items():
        setattr(servicio, campo, valor)
    db.commit()
    db.refresh(servicio)
    return servicio


@app.patch("/servicios/{servicio_id}/estado", response_model=ServicioOut)
def cambiar_estado_servicio(
    servicio_id: int,
    data: EstadoIn,
    db: Session = Depends(get_db),
    _: Persona = Depends(requiere_permiso("servicios")),
):
    servicio = buscar(db, Servicio, servicio_id, "Servicio")
    servicio.estado = data.estado
    db.commit()
    db.refresh(servicio)
    return servicio


@app.delete("/servicios/{servicio_id}")
def borrar_servicio(
    servicio_id: int,
    db: Session = Depends(get_db),
    _: Persona = Depends(requiere_permiso("servicios")),
):
    servicio = buscar(db, Servicio, servicio_id, "Servicio")
    servicio.estado = "Inactivo"
    db.commit()
    return {"message": "Servicio desactivado exitosamente"}



@app.get("/usuarios", response_model=list[UsuarioConPermisosOut])
def ver_clientes(db: Session = Depends(get_db),
    _: Persona = Depends(solo("Administrador"))):
    clientes = db.scalars(select(Cliente).order_by(Cliente.id)).all()
    empleados = db.scalars(select(Empleado).order_by(Empleado.id)).all()
    administradores = db.scalars(
        select(Administrador).order_by(Administrador.id)
    ).all()
    personas = [*clientes, *empleados, *administradores]
    return [
        UsuarioConPermisosOut(
            **UsuarioOut.model_validate(persona).model_dump(),
            permisos=permisos_usuario(db, persona),
        )
        for persona in personas
    ]


@app.get("/permisos/mios", response_model=list[str])
def ver_mis_permisos(
    db: Session = Depends(get_db),
    usuario: Persona = Depends(solo("Empleado", "Administrador")),
):
    return permisos_usuario(db, usuario)


@app.put(
    "/empleados/{empleado_id}/permisos",
    response_model=UsuarioConPermisosOut,
)
def actualizar_permisos_empleado(
    empleado_id: int,
    data: EmpleadoPermisosIn,
    db: Session = Depends(get_db),
    _: Persona = Depends(solo("Administrador")),
):
    empleado = buscar(db, Empleado, empleado_id, "Empleado")
    db.execute(
        delete(EmpleadoPermiso).where(EmpleadoPermiso.empleado_id == empleado_id)
    )
    for codigo in data.permisos:
        permiso = db.scalar(select(Permiso).where(Permiso.codigo == codigo))
        if permiso is None:
            raise HTTPException(
                status_code=503,
                detail="Los permisos del sistema no están inicializados.",
            )
        db.add(EmpleadoPermiso(empleado_id=empleado_id, permiso_id=permiso.id))
    db.commit()
    return UsuarioConPermisosOut(
        **UsuarioOut.model_validate(empleado).model_dump(),
        permisos=permisos_usuario(db, empleado),
    )


@app.post("/usuarios/personal", response_model=UsuarioOut, status_code=201)
def crear_personal(data: PersonalIn, db: Session = Depends(get_db),
    _: Persona = Depends(solo("Administrador"))):

    if buscar_por_correo(db, data.correo.lower()):
        raise HTTPException(status_code=400, detail="El correo ya está registrado")
    persona = MODELOS[data.rol](
        nombre=data.nombre,
        apellido=data.apellido,
        tipo_documento=data.tipo_documento,
        numero_documento=data.numero_documento,
        correo=data.correo.lower(),
        password_hash=crear_hash(data.password),
    )

    db.add(persona)
    db.commit()
    db.refresh(persona)

    return persona


@app.put("/usuarios/{rol}/{usuario_id}", response_model=UsuarioOut)
def actualizar_usuario(
    rol: Literal["Cliente", "Administrador", "Empleado"],
    usuario_id: int,
    data: UsuarioUpdateIn,
    db: Session = Depends(get_db),
    _: Persona = Depends(solo("Administrador")),
):
    persona = buscar(db, MODELOS[rol], usuario_id, rol)
    correo = data.correo.lower()
    existente = buscar_por_correo(db, correo)
    if existente is not None and (existente.rol != rol or existente.id != usuario_id):
        raise HTTPException(status_code=400, detail="El correo ya está registrado")

    nuevo_rol = data.rol or rol
    if nuevo_rol != rol:
        tiene_pedidos = rol == "Cliente" and db.scalar(
            select(Pedido.id).where(Pedido.cliente_id == usuario_id).limit(1)
        ) is not None
        tiene_solicitudes = rol == "Cliente" and db.scalar(
            select(SolicitudServicio.id)
            .where(SolicitudServicio.cliente_id == usuario_id)
            .limit(1)
        ) is not None
        if tiene_pedidos or tiene_solicitudes:
            raise HTTPException(
                status_code=409,
                detail=(
                    "No se puede cambiar el rol de un cliente con pedidos "
                    "o solicitudes de servicio registrados."
                ),
            )
        if rol == "Administrador" and persona.estado == "Activo":
            administradores_activos = db.scalar(
                select(func.count())
                .select_from(Administrador)
                .where(Administrador.estado == "Activo")
            )
            if administradores_activos <= 1:
                raise HTTPException(
                    status_code=409,
                    detail="Debe quedar al menos un administrador activo.",
                )

        nueva_persona = MODELOS[nuevo_rol](
            nombre=data.nombre,
            apellido=data.apellido,
            tipo_documento=persona.tipo_documento,
            numero_documento=persona.numero_documento,
            correo=correo,
            password_hash=(
                crear_hash(data.password)
                if data.password is not None
                else persona.password_hash
            ),
            estado=persona.estado,
        )
        db.add(nueva_persona)
        db.execute(
            delete(PasswordResetToken).where(
                PasswordResetToken.usuario_rol == rol,
                PasswordResetToken.usuario_id == usuario_id,
            )
        )
        if rol == "Empleado":
            db.execute(
                delete(EmpleadoPermiso).where(
                    EmpleadoPermiso.empleado_id == usuario_id
                )
            )
        if rol == "Cliente":
            db.execute(delete(Direccion).where(Direccion.cliente_id == usuario_id))
        db.delete(persona)
        db.commit()
        db.refresh(nueva_persona)
        return nueva_persona

    persona.nombre = data.nombre
    persona.apellido = data.apellido
    persona.correo = correo
    if data.password is not None:
        persona.password_hash = crear_hash(data.password)

    db.commit()
    db.refresh(persona)
    return persona


@app.patch("/usuarios/{rol}/{usuario_id}/estado", response_model=UsuarioOut)
def cambiar_estado_usuario(rol: Literal["Cliente", "Administrador", "Empleado"], usuario_id: int,
    data: EstadoIn, db: Session = Depends(get_db),
    _: Persona = Depends(solo("Administrador"))):
    persona = buscar(db, MODELOS[rol], usuario_id, rol)
    if rol == "Administrador" and persona.estado == "Activo" and data.estado == "Inactivo":
        administradores_activos = db.scalar(
            select(func.count())
            .select_from(Administrador)
            .where(Administrador.estado == "Activo")
        )
        if administradores_activos <= 1:
            raise HTTPException(
                status_code=409,
                detail="Debe quedar al menos un administrador activo.",
            )
    persona.estado = data.estado

    db.commit()
    db.refresh(persona)

    return persona


@app.delete("/usuarios/{rol}/{usuario_id}")
def borrar_usuario(
    rol: Literal["Cliente", "Empleado"],
    usuario_id: int,
    db: Session = Depends(get_db),
    _: Persona = Depends(solo("Administrador")),
):
    persona = buscar(db, MODELOS[rol], usuario_id, rol)
    if rol == "Cliente":
        tiene_pedidos = db.scalar(
            select(Pedido.id).where(Pedido.cliente_id == usuario_id).limit(1)
        ) is not None
        tiene_solicitudes = db.scalar(
            select(SolicitudServicio.id)
            .where(SolicitudServicio.cliente_id == usuario_id)
            .limit(1)
        ) is not None
        if tiene_pedidos or tiene_solicitudes:
            raise HTTPException(
                status_code=409,
                detail=(
                    "No se puede eliminar un cliente con pedidos o solicitudes "
                    "de servicio registrados."
                ),
            )

    if rol == "Empleado":
        db.execute(
            delete(EmpleadoPermiso).where(EmpleadoPermiso.empleado_id == usuario_id)
        )
    if rol == "Cliente":
        db.execute(delete(Direccion).where(Direccion.cliente_id == usuario_id))
    db.delete(persona)
    db.commit()
    return {"message": "Usuario eliminado exitosamente"}


@app.post("/pedidos", response_model=PedidoOut, status_code=201)
def crear_pedido(data: PedidoIn, db: Session = Depends(get_db),
    cliente: Persona = Depends(solo("Cliente"))):
    productos = []
    subtotal = 0
    for item in data.items:
        producto = db.scalar(
            select(Producto)
            .where(Producto.id == item.producto_id)
            .with_for_update()
        )
        if producto is None:
            raise HTTPException(status_code=404, detail="Producto no encontrado")
        if producto.estado != "Activo":
            raise HTTPException(status_code=400, detail=f"'{producto.nombre}' no está disponible")
        if item.cantidad > producto.stock:
            raise HTTPException(
                status_code=400,
                detail=f"Stock insuficiente para '{producto.nombre}'. Disponibles: {producto.stock}.",
            )
        productos.append((producto, item.cantidad))
        subtotal += producto.precio * item.cantidad

    direccion = db.scalar(
        select(Direccion).where(
            Direccion.cliente_id == cliente.id,
            Direccion.telefono == data.telefono,
            Direccion.direccion == data.direccion,
            Direccion.ciudad == data.ciudad,
            Direccion.departamento == data.departamento,
        )
    )
    if direccion is None:
        direccion = Direccion(
            cliente_id=cliente.id,
            telefono=data.telefono,
            direccion=data.direccion,
            ciudad=data.ciudad,
            departamento=data.departamento,
        )
        db.add(direccion)

    pedido = Pedido(
        cliente_id=cliente.id,
        estado="Pendiente de pago",
        telefono=data.telefono,
        direccion=data.direccion,
        ciudad=data.ciudad,
        departamento=data.departamento,
        subtotal=subtotal,
        envio=0,
        total=subtotal,
    )
    pedido.items.extend(
        PedidoItem(
            producto_id=producto.id,
            nombre=producto.nombre,
            precio=producto.precio,
            cantidad=cantidad,
        )
        for producto, cantidad in productos
    )

    db.add(pedido)
    db.commit()
    db.refresh(pedido)

    return pedido


@app.get("/pedidos", response_model=list[PedidoOut])
def ver_pedidos(cliente_id: int | None = None, db: Session = Depends(get_db),
    usuario: Persona = Depends(usuario_actual)):
    consulta = select(Pedido).options(
        selectinload(Pedido.cliente),
        selectinload(Pedido.items),
    )
    if usuario.rol == "Cliente":
        consulta = consulta.where(Pedido.cliente_id == usuario.id)
    else:
        verificar_permiso(db, usuario, "ventas")
        if cliente_id:
            consulta = consulta.where(Pedido.cliente_id == cliente_id)
    return db.scalars(consulta.order_by(Pedido.id.desc())).all()


@app.get("/pedidos/{pedido_id}", response_model=PedidoOut)
def ver_pedido(
    pedido_id: int,
    db: Session = Depends(get_db),
    usuario: Persona = Depends(usuario_actual),
):
    pedido = buscar(db, Pedido, pedido_id, "Pedido")
    if usuario.rol == "Cliente":
        if pedido.cliente_id != usuario.id:
            raise HTTPException(status_code=404, detail="Pedido no encontrado")
    else:
        verificar_permiso(db, usuario, "ventas")
    return pedido


@app.patch("/pedidos/{pedido_id}/estado", response_model=PedidoOut)
def cambiar_estado_pedido(pedido_id: int, data: EstadoPedidoIn, db: Session = Depends(get_db),
    usuario: Persona = Depends(solo("Administrador", "Empleado"))):
    verificar_permiso(db, usuario, "ventas")
    pedido = buscar(db, Pedido, pedido_id, "Pedido")
    if (
        data.estado in {"En proceso", "Entrega"}
        and pedido.estado != "Realizado"
        and db.scalar(
            select(Pago.id).where(
                Pago.pedido_id == pedido_id,
                Pago.estado == "Aprobado",
            )
        ) is None
    ):
        raise HTTPException(
            status_code=409,
            detail="No se puede procesar un pedido sin un pago aprobado.",
        )
    pedido.estado = data.estado

    db.commit()
    db.refresh(pedido)

    return pedido


@app.delete("/pedidos/{pedido_id}")
def borrar_pedido(pedido_id: int, db: Session = Depends(get_db),
    _: Persona = Depends(requiere_permiso("ventas"))):
    db.delete(buscar(db, Pedido, pedido_id, "Pedido"))
    db.commit()
    return {"message": "Pedido eliminado exitosamente"}


@app.post("/transacciones", response_model=TransaccionOut, status_code=201)
def iniciar_transaccion_simulada(
    data: TransaccionIn,
    db: Session = Depends(get_db),
    cliente: Persona = Depends(solo("Cliente")),
):
    pedido = buscar(db, Pedido, data.pedido_id, "Pedido")
    if pedido.cliente_id != cliente.id:
        raise HTTPException(status_code=404, detail="Pedido no encontrado")

    existente = db.scalar(
        select(Transaccion)
        .join(Pago, Pago.id == Transaccion.pago_id)
        .where(Pago.pedido_id == pedido.id)
        .options(selectinload(Transaccion.pago))
    )
    if existente is not None and existente.estado == "Aprobada":
        return existente
    if pedido.estado != "Pendiente de pago":
        raise HTTPException(
            status_code=409,
            detail="El pedido no está pendiente de pago.",
        )

    for item in pedido.items:
        if item.producto_id is None:
            db.rollback()
            raise HTTPException(
                status_code=409,
                detail="Este pedido antiguo no puede pagarse desde la simulación.",
            )
        resultado = db.execute(
            update(Producto)
            .where(
                Producto.id == item.producto_id,
                Producto.estado == "Activo",
                Producto.stock >= item.cantidad,
            )
            .values(stock=Producto.stock - item.cantidad)
            .execution_options(synchronize_session=False)
        )
        if resultado.rowcount != 1:
            db.rollback()
            raise HTTPException(
                status_code=409,
                detail=(
                    f"El stock de '{item.nombre}' cambió y ya no alcanza para "
                    "completar el pedido."
                ),
            )

    pago = Pago(
        pedido_id=pedido.id,
        monto=pedido.total,
        metodo=data.metodo,
        estado="Aprobado",
    )
    db.add(pago)
    db.flush()
    transaccion = Transaccion(
        pago_id=pago.id,
        referencia=f"SIM-{secrets.token_hex(8).upper()}",
        proveedor="Simulado",
        estado="Aprobada",
        detalle=(
            f"Simulación aprobada con {data.metodo}; "
            "no se realizó ningún cobro real."
        ),
    )
    pedido.estado = "En proceso"
    db.add(transaccion)
    db.commit()
    db.refresh(transaccion)
    return transaccion


@app.get("/transacciones", response_model=list[TransaccionOut])
def ver_transacciones(
    db: Session = Depends(get_db),
    usuario: Persona = Depends(usuario_actual),
):
    consulta = select(Transaccion).options(
        selectinload(Transaccion.pago)
        .selectinload(Pago.pedido)
        .selectinload(Pedido.cliente)
    )
    if usuario.rol == "Cliente":
        consulta = consulta.join(Pago).join(Pedido).where(
            Pedido.cliente_id == usuario.id
        )
    else:
        verificar_permiso(db, usuario, "ventas")
    return db.scalars(consulta.order_by(Transaccion.id.desc())).all()


def consultar_graficas_dashboard(
    db: Session, hoy: date | None = None
) -> GraficasDashboardOut:
    fecha_actual = hoy or date.today()
    mes_actual = fecha_actual.year * 12 + fecha_actual.month - 1
    mes_inicio = mes_actual - 11
    anio_inicio, numero_mes_inicio = divmod(mes_inicio, 12)
    fecha_inicio = date(anio_inicio, numero_mes_inicio + 1, 1)
    mes_siguiente = mes_actual + 1
    anio_siguiente, numero_mes_siguiente = divmod(mes_siguiente, 12)
    fecha_fin = date(anio_siguiente, numero_mes_siguiente + 1, 1)

    ingresos_por_dia = db.execute(
        select(Pago.fecha, func.sum(Pago.monto))
        .where(
            Pago.estado == "Aprobado",
            Pago.fecha >= fecha_inicio,
            Pago.fecha < fecha_fin,
        )
        .group_by(Pago.fecha)
    ).all()
    totales_mensuales = {}
    for fecha_pago, total in ingresos_por_dia:
        clave = (fecha_pago.year, fecha_pago.month)
        totales_mensuales[clave] = totales_mensuales.get(clave, 0) + int(total or 0)

    ventas_por_mes = []
    for desplazamiento in range(12):
        numero_mes = mes_inicio + desplazamiento
        anio, indice_mes = divmod(numero_mes, 12)
        mes = indice_mes + 1
        ventas_por_mes.append(
            {
                "anio": anio,
                "mes": mes,
                "etiqueta": f"{ETIQUETAS_MESES[mes - 1]} {anio}",
                "total": totales_mensuales.get((anio, mes), 0),
            }
        )

    pedidos_pagados = (
        select(Pago.pedido_id)
        .where(
            Pago.estado == "Aprobado",
            Pago.fecha >= fecha_inicio,
            Pago.fecha < fecha_fin,
        )
        .distinct()
    )
    unidades_por_categoria = {
        "Buzos": 0,
        "Chaquetas": 0,
    }
    unidades_vendidas = db.execute(
        select(Producto.categoria, func.sum(PedidoItem.cantidad))
        .select_from(PedidoItem)
        .join(Producto, Producto.id == PedidoItem.producto_id)
        .where(PedidoItem.pedido_id.in_(pedidos_pagados))
        .group_by(Producto.categoria)
    ).all()
    for categoria, unidades in unidades_vendidas:
        if categoria in unidades_por_categoria:
            unidades_por_categoria[categoria] = int(unidades or 0)

    return GraficasDashboardOut(
        ventas_por_mes=ventas_por_mes,
        unidades_por_categoria=[
            {"categoria": categoria, "unidades": unidades}
            for categoria, unidades in unidades_por_categoria.items()
        ],
    )


@app.get("/dashboard/graficas", response_model=GraficasDashboardOut)
def ver_graficas_dashboard(
    db: Session = Depends(get_db),
    usuario: Persona = Depends(solo("Administrador", "Empleado")),
):
    verificar_permiso(db, usuario, "ventas")
    return consultar_graficas_dashboard(db)


@app.get("/transacciones/pedido/{pedido_id}", response_model=TransaccionOut)
def ver_transaccion_pedido(
    pedido_id: int,
    db: Session = Depends(get_db),
    usuario: Persona = Depends(usuario_actual),
):
    pedido = buscar(db, Pedido, pedido_id, "Pedido")
    if usuario.rol == "Cliente":
        if pedido.cliente_id != usuario.id:
            raise HTTPException(status_code=404, detail="Pedido no encontrado")
    else:
        verificar_permiso(db, usuario, "ventas")
    transaccion = db.scalar(
        select(Transaccion)
        .join(Pago, Pago.id == Transaccion.pago_id)
        .where(Pago.pedido_id == pedido_id)
        .options(
            selectinload(Transaccion.pago)
            .selectinload(Pago.pedido)
            .selectinload(Pedido.cliente)
        )
        .order_by(Transaccion.id.desc())
    )
    if transaccion is None:
        raise HTTPException(status_code=404, detail="Transacción no encontrada")
    return transaccion


@app.get("/transacciones/{transaccion_id}", response_model=TransaccionOut)
def ver_transaccion(
    transaccion_id: int,
    db: Session = Depends(get_db),
    usuario: Persona = Depends(usuario_actual),
):
    transaccion = db.scalar(
        select(Transaccion)
        .where(Transaccion.id == transaccion_id)
        .options(
            selectinload(Transaccion.pago)
            .selectinload(Pago.pedido)
            .selectinload(Pedido.cliente)
        )
    )
    if transaccion is None:
        raise HTTPException(status_code=404, detail="Transacción no encontrada")
    pedido = buscar(db, Pedido, transaccion.pago.pedido_id, "Pedido")
    if usuario.rol == "Cliente":
        if pedido.cliente_id != usuario.id:
            raise HTTPException(status_code=404, detail="Transacción no encontrada")
    else:
        verificar_permiso(db, usuario, "ventas")
    return transaccion


@app.get("/mensajes", response_model=list[MensajeOut])
def ver_mensajes(db: Session = Depends(get_db),
    usuario: Persona = Depends(solo("Administrador", "Empleado"))):
    verificar_permiso(db, usuario, "mensajes")
    return db.scalars(select(Mensaje).order_by(Mensaje.id.desc())).all()


@app.delete("/mensajes/{mensaje_id}")
def borrar_mensaje(mensaje_id: int, db: Session = Depends(get_db),
    usuario: Persona = Depends(solo("Administrador", "Empleado"))):
    verificar_permiso(db, usuario, "mensajes")
    db.delete(buscar(db, Mensaje, mensaje_id, "Mensaje"))
    db.commit()
    return {"message": "Mensaje eliminado exitosamente"}


@app.post("/contacto", status_code=201)
def enviar_mensaje(data: MensajeIn, db: Session = Depends(get_db)):

    db.add(Mensaje(**data.model_dump()))
    db.commit()

    return {"message": "Mensaje enviado correctamente"}


@app.post(
    "/solicitudes-servicio",
    response_model=SolicitudServicioOut,
    status_code=201,
)
def crear_solicitud_servicio(
    data: SolicitudServicioIn,
    db: Session = Depends(get_db),
    cliente: Persona = Depends(solo("Cliente")),
):
    servicio = buscar(db, Servicio, data.servicio_id, "Servicio")
    if servicio.estado != "Activo":
        raise HTTPException(status_code=400, detail="El servicio no está disponible.")
    solicitud = SolicitudServicio(
        cliente_id=cliente.id,
        nombre_cliente=f"{cliente.nombre} {cliente.apellido}",
        correo=cliente.correo,
        telefono=data.telefono,
        servicio=servicio.nombre,
        mensaje=data.mensaje,
    )
    db.add(solicitud)
    db.commit()
    db.refresh(solicitud)
    return solicitud


@app.get(
    "/solicitudes-servicio",
    response_model=list[SolicitudServicioOut],
)
def ver_solicitudes_servicio(
    db: Session = Depends(get_db),
    usuario: Persona = Depends(usuario_actual),
):
    consulta = select(SolicitudServicio)
    if usuario.rol == "Cliente":
        consulta = consulta.where(SolicitudServicio.cliente_id == usuario.id)
    else:
        verificar_permiso(db, usuario, "servicios")
    return db.scalars(consulta.order_by(SolicitudServicio.id.desc())).all()


@app.patch(
    "/solicitudes-servicio/{solicitud_id}/estado",
    response_model=SolicitudServicioOut,
)
def cambiar_estado_solicitud_servicio(
    solicitud_id: int,
    data: EstadoSolicitudServicioIn,
    db: Session = Depends(get_db),
    usuario: Persona = Depends(solo("Administrador", "Empleado")),
):
    verificar_permiso(db, usuario, "servicios")
    solicitud = buscar(db, SolicitudServicio, solicitud_id, "Solicitud de servicio")
    solicitud.estado = data.estado
    db.commit()
    db.refresh(solicitud)
    return solicitud


@app.put(
    "/solicitudes-servicio/{solicitud_id}/respuesta",
    response_model=SolicitudServicioOut,
)
def responder_solicitud_servicio(
    solicitud_id: int,
    data: RespuestaSolicitudServicioIn,
    db: Session = Depends(get_db),
    usuario: Persona = Depends(solo("Administrador", "Empleado")),
):
    verificar_permiso(db, usuario, "servicios")
    solicitud = buscar(db, SolicitudServicio, solicitud_id, "Solicitud de servicio")
    try:
        config = obtener_configuracion_correo()
        enviar_correo_respuesta_servicio(
            solicitud.correo,
            solicitud.nombre_cliente,
            solicitud.servicio,
            solicitud.mensaje,
            data.respuesta,
            config,
        )
    except (OSError, RuntimeError, smtplib.SMTPException, ValueError) as error:
        logger.exception("No se pudo notificar la respuesta de servicio")
        raise HTTPException(
            status_code=503,
            detail=(
                "No se pudo enviar la respuesta por correo. "
                "La solicitud no fue marcada como respondida."
            ),
        ) from error

    solicitud.respuesta = data.respuesta
    solicitud.estado = "Respondida"
    solicitud.respondido_en = date.today()
    db.commit()
    db.refresh(solicitud)
    return solicitud