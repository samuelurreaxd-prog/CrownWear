# Backend CrownWear

## Ejecución local

Ejecuta estos comandos desde la carpeta `backend`:

```powershell
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
uvicorn main:app --reload
```

La API estará disponible en `http://127.0.0.1:8000`; la documentación interactiva está en `/docs`.

## Contraseñas de cuentas nuevas

El registro público y la creación de cuentas de personal en el dashboard exigen contraseñas de 10 a 20 caracteres, con mayúscula, minúscula, número y carácter especial; no pueden incluir el nombre ni el apellido y deben coincidir con su confirmación. Por el límite de bcrypt, tampoco pueden superar 72 bytes en UTF-8. Las contraseñas existentes siguen siendo válidas y el inicio de sesión no aplica estas reglas retroactivamente.

El registro y la creación de cuentas de personal también solicitan tipo de documento (`C.C`, `T.I`, `C.E`, `Pasaporte` o `NIT`) y un número de 5 a 30 caracteres. Las cuentas antiguas conservan sus datos y reciben valores vacíos para estos campos hasta que se actualicen.

## Pedidos y mensajes

Los clientes pueden confirmar pedidos desde el checkout y consultar su estado en «Mis pedidos». Se permite comprar hasta 99 unidades en total por pedido; para agregar más, se debe realizar otro pedido. El backend valida este límite y guarda el pedido como pendiente de pago sin descontar existencias. La pantalla ofrece métodos de demostración identificados como Nequi, Bancolombia, Efecty y PSE; no están conectados a esos proveedores ni realizan cobros. Al confirmar, el backend registra la transacción simulada y descuenta el stock de forma atómica. No solicita claves, PIN ni datos financieros. Empleados y administradores con permiso de ventas pueden consultar y gestionar pedidos y transacciones desde el dashboard.

Los servicios, pedidos, detalles de pedido, direcciones de entrega, pagos y transacciones se almacenan en tablas independientes. El backend agrega de forma idempotente los campos de entrega y totales a pedidos existentes, conservando los registros previos.

Los clientes también pueden enviar solicitudes para los servicios de estampados y cosido. Se guardan con los datos del cliente, su correo y teléfono de contacto; empleados y administradores con permiso de servicios pueden leerlas, cambiar su estado y responder desde el dashboard. La respuesta se envía al correo de la cuenta y solo se marca como respondida cuando el envío SMTP tiene éxito. El teléfono queda disponible para seguimiento manual.

## Catálogo de productos

Cada producto tiene un ID generado por la base de datos, nombre, categoría (`Buzos` o `Chaquetas`), marca, precio en COP y stock disponible. Empleados y administradores con permiso de productos pueden crear, editar, activar/desactivar y eliminar productos desde el dashboard. Al iniciar, el backend agrega las columnas de marca y stock si la tabla de productos ya existía.

El administrador concede individualmente a cada empleado permisos para gestionar productos, servicios y solicitudes, ventas (pedidos y transacciones) y mensajes de contacto. Los permisos se verifican tanto en la interfaz del dashboard como en los endpoints del backend; el administrador conserva acceso global.

Los administradores pueden consultar y editar clientes y empleados desde la sección Usuarios. Pueden actualizar nombre, apellido y correo; la contraseña es opcional y solo cambia si se proporciona una nueva.

Desde el dashboard, los administradores también pueden eliminar productos, cuentas de clientes o empleados, pedidos y mensajes de contacto. Si un cliente tiene pedidos asociados, primero hay que eliminar esos pedidos para conservar la integridad de la base de datos. Las acciones de borrado solicitan confirmación en la interfaz.

Los clientes, empleados y administradores pueden editar sus propios datos desde el menú de perfil. Para cambiar la contraseña se solicita verificar la contraseña actual.

## Despliegue

Configura `DATABASE_URL`, `ADMIN_CORREO`, `ADMIN_PASSWORD`, `EMPLEADO_CORREO`, `EMPLEADO_PASSWORD`, `FRONTEND_ORIGINS`, `FRONTEND_URL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` y `SMTP_FROM` en las variables de entorno del proveedor. Los correos y contraseñas de las cuentas iniciales son obligatorios; el backend no crea cuentas con contraseñas predeterminadas. `FRONTEND_ORIGINS` debe contener el origen público del frontend para CORS y `FRONTEND_URL` debe ser el origen base usado en los enlaces de recuperación, por ejemplo `https://tienda.example.com`. `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` y `SMTP_FROM` deben corresponder a una cuenta SMTP habilitada para enviar correo. La base de datos debe aceptar conexiones desde el servicio desplegado. No publiques `.env` ni subas sus secretos al repositorio.

El asistente de CrownWear usa la API de Gemini desde el backend. Configura `GEMINI_API_KEY` como secreto y `GEMINI_MODEL` para elegir el modelo (Render usa `gemini-4-carbon` por defecto). El chat solo se muestra a usuarios con sesión activa y el endpoint `/chatbot` requiere las cabeceras de usuario autenticado usadas por el resto de la API. La clave nunca debe exponerse en variables `VITE_*` ni enviarse al navegador.

Usa `pip install -r requirements.txt` como comando de instalación y, en un proveedor Linux que inyecte `PORT`, como comando de inicio:

```bash
uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}
```

El archivo `render.yaml` contiene esta configuración para Render. Define allí las variables marcadas como secretas en el panel de Render; no guardes sus valores en ese archivo.

## Restablecer una contraseña

Si un login responde con `500` y el log muestra `ValueError: Invalid salt`, la cuenta tiene un hash inválido. Desde la carpeta `backend`, ejecuta:

```powershell
python restablecer_password.py
```

El programa solicita el correo de la cuenta y la nueva contraseña sin mostrarla en pantalla. Comprueba que `DATABASE_URL` apunte a la base correcta antes de ejecutarlo.
