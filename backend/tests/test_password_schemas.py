import unittest

from pydantic import ValidationError

from usuarios.schemas.schemas import (
    LoginIn,
    MensajeIn,
    PedidoIn,
    PersonalIn,
    RegistroIn,
    TransaccionIn,
)


class RegistroPasswordTests(unittest.TestCase):
    def crear_registro(self, password="RopaSegura9!", confirmacion=None):
        return RegistroIn(
            nombre="Ana",
            apellido="Pérez",
            tipo_documento="C.C",
            numero_documento="123456789",
            correo="ana@example.com",
            password=password,
            password_confirmacion=(
                password if confirmacion is None else confirmacion
            ),
        )

    def test_acepta_contrasena_que_cumple_todas_las_reglas(self):
        self.assertEqual(self.crear_registro().password, "RopaSegura9!")

    def test_rechaza_contrasena_con_menos_de_10_caracteres(self):
        with self.assertRaises(ValidationError):
            self.crear_registro("Clave9!")

    def test_rechaza_contrasena_que_incluye_nombre_o_apellido_sin_importar_mayusculas(self):
        for password in ("AnaSegura9!", "PérezSegura9!"):
            with self.subTest(password=password):
                with self.assertRaises(ValidationError):
                    self.crear_registro(password)

    def test_rechaza_contrasena_sin_cada_tipo_de_caracter_requerido(self):
        for password in (
            "ropasegura9!",
            "ROPASEGURA9!",
            "RopaSegura!!",
            "RopaSegura99",
        ):
            with self.subTest(password=password):
                with self.assertRaises(ValidationError):
                    self.crear_registro(password)

    def test_rechaza_contrasena_mayor_a_20_caracteres(self):
        with self.assertRaises(ValidationError):
            self.crear_registro("RopaSeguraConClave9!!")

    def test_rechaza_contrasena_que_supera_el_limite_de_bytes_de_bcrypt(self):
        with self.assertRaises(ValidationError):
            self.crear_registro("Áá１🔒" + "🔒" * 16)

    def test_rechaza_confirmacion_distinta(self):
        with self.assertRaises(ValidationError):
            self.crear_registro(confirmacion="OtraClave9!")

    def test_valida_y_normaliza_numero_de_documento(self):
        registro = RegistroIn(
            nombre="Ana",
            apellido="Pérez",
            tipo_documento="C.E",
            numero_documento="  ABC12345  ",
            correo="ana@example.com",
            password="RopaSegura9!",
            password_confirmacion="RopaSegura9!",
        )
        self.assertEqual(registro.numero_documento, "ABC12345")

    def test_rechaza_tipo_o_numero_de_documento_no_validos(self):
        datos = {
            "nombre": "Ana",
            "apellido": "Pérez",
            "tipo_documento": "ID",
            "numero_documento": "123456789",
            "correo": "ana@example.com",
            "password": "RopaSegura9!",
            "password_confirmacion": "RopaSegura9!",
        }
        with self.assertRaises(ValidationError):
            RegistroIn(**datos)

        datos["tipo_documento"] = "C.C"
        datos["numero_documento"] = "    "
        with self.assertRaises(ValidationError):
            RegistroIn(**datos)

    def test_dashboard_alta_de_personal_aplica_las_mismas_reglas(self):
        with self.assertRaises(ValidationError):
            PersonalIn(
                nombre="Ana",
                apellido="Pérez",
                tipo_documento="T.I",
                numero_documento="123456789",
                correo="ana@example.com",
                password="RopaSegura9!",
                password_confirmacion="OtraClave9!",
                rol="Empleado",
            )

    def test_login_sigue_aceptando_contrasenas_anteriores_a_la_politica(self):
        self.assertEqual(LoginIn(correo="ana@example.com", password="Vieja1").password, "Vieja1")

    def test_pedido_rechaza_productos_repetidos(self):
        with self.assertRaises(ValidationError):
            PedidoIn(items=[
                {"producto_id": 1, "cantidad": 1},
                {"producto_id": 1, "cantidad": 2},
            ])

    def test_metodo_de_pago_solo_acepta_opciones_simuladas_disponibles(self):
        for metodo in ("Nequi", "Bancolombia", "Efecty", "PSE"):
            with self.subTest(metodo=metodo):
                self.assertEqual(
                    TransaccionIn(pedido_id=1, metodo=metodo).metodo,
                    metodo,
                )

        with self.assertRaises(ValidationError):
            TransaccionIn(pedido_id=1, metodo="Otro proveedor")

    def test_mensaje_acepta_y_valida_todos_los_datos_de_contacto(self):
        mensaje = MensajeIn(
            nombre="Ana Pérez",
            correo="ana@example.com",
            telefono="+57 300 123 4567",
            asunto="Consulta sobre pedidos",
            mensaje="Quisiera conocer el estado de mi pedido.",
        )
        self.assertEqual(mensaje.telefono, "+57 300 123 4567")
        self.assertEqual(mensaje.asunto, "Consulta sobre pedidos")


if __name__ == "__main__":
    unittest.main()
