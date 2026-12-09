import html
import os
import smtplib
import ssl
from dataclasses import dataclass
from email.message import EmailMessage
from email.utils import formataddr
from urllib.parse import urlencode, urlparse


@dataclass(frozen=True)
class ConfiguracionCorreo:
    host: str
    puerto: int
    usuario: str
    password: str
    remitente: str
    url_frontend: str


def obtener_configuracion_correo() -> ConfiguracionCorreo:
    nombres = (
        "SMTP_HOST",
        "SMTP_PORT",
        "SMTP_USER",
        "SMTP_PASSWORD",
        "SMTP_FROM",
        "FRONTEND_URL",
    )
    valores = {nombre: os.getenv(nombre, "").strip() for nombre in nombres}
    faltantes = [nombre for nombre, valor in valores.items() if not valor]
    if faltantes:
        raise RuntimeError(
            "Falta configurar el servicio de correo: " + ", ".join(faltantes)
        )

    try:
        puerto = int(valores["SMTP_PORT"])
    except ValueError as error:
        raise RuntimeError("SMTP_PORT debe ser un número válido.") from error
    if not 1 <= puerto <= 65535:
        raise RuntimeError("SMTP_PORT está fuera del rango permitido.")

    frontend = urlparse(valores["FRONTEND_URL"])
    if frontend.scheme not in {"http", "https"} or not frontend.netloc:
        raise RuntimeError("FRONTEND_URL debe ser una URL HTTP o HTTPS válida.")

    return ConfiguracionCorreo(
        host=valores["SMTP_HOST"],
        puerto=puerto,
        usuario=valores["SMTP_USER"],
        password=valores["SMTP_PASSWORD"],
        remitente=valores["SMTP_FROM"],
        url_frontend=valores["FRONTEND_URL"].rstrip("/"),
    )


def construir_enlace_restablecimiento(token: str, config: ConfiguracionCorreo) -> str:
    return (
        f"{config.url_frontend}/recuperar?"
        f"{urlencode({'token': token})}"
    )


def _enviar_correo(mensaje: EmailMessage, config: ConfiguracionCorreo) -> None:
    context = ssl.create_default_context()
    if config.puerto == 465:
        with smtplib.SMTP_SSL(
            config.host, config.puerto, timeout=20, context=context
        ) as servidor:
            servidor.login(config.usuario, config.password)
            servidor.send_message(mensaje)
    else:
        with smtplib.SMTP(config.host, config.puerto, timeout=20) as servidor:
            servidor.ehlo()
            servidor.starttls(context=context)
            servidor.ehlo()
            servidor.login(config.usuario, config.password)
            servidor.send_message(mensaje)


def enviar_correo_recuperacion(
    destinatario: str,
    nombre: str,
    enlace: str,
    config: ConfiguracionCorreo,
) -> None:
    mensaje = EmailMessage()
    mensaje["Subject"] = "Restablece tu contraseña de CrownWear"
    mensaje["From"] = formataddr(("CrownWear", config.remitente))
    mensaje["To"] = destinatario

    texto = (
        f"Hola {nombre},\n\n"
        "Recibimos una solicitud para restablecer la contraseña de tu cuenta CrownWear.\n"
        "Usa el siguiente enlace dentro de los próximos 30 minutos:\n\n"
        f"{enlace}\n\n"
        "Si no solicitaste este cambio, puedes ignorar este mensaje."
    )
    mensaje.set_content(texto)
    mensaje.add_alternative(
        "<html><body>"
        f"<p>Hola {html.escape(nombre)},</p>"
        "<p>Recibimos una solicitud para restablecer la contraseña de tu cuenta CrownWear.</p>"
        "<p>Usa el siguiente enlace dentro de los próximos 30 minutos:</p>"
        f'<p><a href="{html.escape(enlace, quote=True)}">Restablecer contraseña</a></p>'
        "<p>Si no solicitaste este cambio, puedes ignorar este mensaje.</p>"
        "</body></html>",
        subtype="html",
    )

    _enviar_correo(mensaje, config)


def enviar_correo_respuesta_servicio(
    destinatario: str,
    nombre: str,
    servicio: str,
    mensaje_cliente: str,
    respuesta: str,
    config: ConfiguracionCorreo,
) -> None:
    correo = EmailMessage()
    correo["Subject"] = f"Respuesta a tu solicitud de {servicio} - CrownWear"
    correo["From"] = formataddr(("CrownWear", config.remitente))
    correo["To"] = destinatario

    texto = (
        f"Hola {nombre},\n\n"
        f"Respondimos tu solicitud de {servicio}.\n\n"
        f"Tu mensaje:\n{mensaje_cliente}\n\n"
        f"Respuesta de CrownWear:\n{respuesta}\n"
    )
    correo.set_content(texto)
    correo.add_alternative(
        "<html><body>"
        f"<p>Hola {html.escape(nombre)},</p>"
        f"<p>Respondimos tu solicitud de {html.escape(servicio)}.</p>"
        f"<p><strong>Tu mensaje:</strong><br>"
        f"{html.escape(mensaje_cliente).replace(chr(10), '<br>')}</p>"
        f"<p><strong>Respuesta de CrownWear:</strong><br>"
        f"{html.escape(respuesta).replace(chr(10), '<br>')}</p>"
        "</body></html>",
        subtype="html",
    )
    _enviar_correo(correo, config)
