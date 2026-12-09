import logging

import bcrypt

logger = logging.getLogger(__name__)


def crear_hash(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verificar_password(password: str, hash_guardado: str | None) -> bool:
    if not isinstance(hash_guardado, str) or not hash_guardado:
        logger.warning("Se rechazó la autenticación por un hash de contraseña vacío o inválido")
        return False

    try:
        return bcrypt.checkpw(password.encode(), hash_guardado.encode())
    except (TypeError, ValueError):
        logger.warning("Se rechazó la autenticación por un hash de contraseña malformado")
        return False