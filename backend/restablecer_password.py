from getpass import getpass

from sqlalchemy import select

from database import SessionLocal
from security import crear_hash
from usuarios.models.models import Administrador, Cliente, Empleado

MODELOS = (Cliente, Administrador, Empleado)


def main():
    correo = input("Correo de la cuenta que deseas restablecer: ").strip().lower()
    password = getpass("Nueva contraseña (10-45 caracteres): ")
    confirmacion = getpass("Confirma la nueva contraseña: ")

    if not 10 <= len(password) <= 45:
        raise SystemExit("La contraseña debe tener entre 10 y 45 caracteres.")
    if len(password.encode("utf-8")) > 72:
        raise SystemExit("La contraseña excede el límite de bytes permitido por bcrypt.")
    if password != confirmacion:
        raise SystemExit("Las contraseñas no coinciden.")

    with SessionLocal() as db:
        cuentas = []
        for modelo in MODELOS:
            cuenta = db.scalar(select(modelo).where(modelo.correo == correo))
            if cuenta is not None:
                cuentas.append(cuenta)

        if not cuentas:
            raise SystemExit("No se encontró una cuenta con ese correo.")
        if len(cuentas) > 1:
            raise SystemExit("Hay más de una cuenta con ese correo; no se modificó ninguna.")

        cuentas[0].password_hash = crear_hash(password)
        db.commit()

    print("Contraseña restablecida correctamente.")


if __name__ == "__main__":
    main()
