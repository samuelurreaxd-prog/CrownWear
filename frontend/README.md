# CrownWear

Sitio web desarrollado con React y Vite para una tienda de buzos y chaquetas.

## Desarrollo

```bash
npm install
npm run dev
```

## Produccion

```bash
npm run build
```

## Conexión con el backend

En desarrollo local, el frontend usa `http://localhost:8000` como dirección predeterminada de la API. Para cambiarla, crea `frontend/.env.local` con:

```env
VITE_API_URL=http://localhost:8000
```

En producción, el frontend usa `https://crownwear0.onrender.com` como URL de la API. Si cambia, configura `VITE_API_URL` en el entorno de compilación del frontend con el origen HTTPS público del backend (sin `/docs`) y vuelve a desplegar el frontend. El frontend publicado no usa `localhost` como alternativa. Inicia el backend por separado en desarrollo y asegúrate de que su base de datos esté disponible antes de iniciar sesión o abrir el mercado y los dashboards.

## Imágenes de productos

Las imágenes locales disponibles están en `src/assets/images` y se registran en `src/data/imagenesProducto.js`. Al crear o editar un producto desde el dashboard puedes elegir una de esas imágenes o proporcionar una URL externa. El Mercado resuelve las imágenes locales desde los archivos empaquetados por Vite.

Para agregar otra imagen local, guarda el archivo en `src/assets/images` e impórtalo y regístralo en `src/data/imagenesProducto.js`.

Desde las tarjetas del Mercado, los clientes, empleados y administradores pueden abrir la página de detalle de cada producto. Los clientes pueden añadir productos al carrito desde el Mercado o su detalle; el carrito se conserva al navegar por la aplicación y se puede revisar en `/carrito`.

El carrito permite cambiar cantidades, quitar productos y consultar subtotales. El máximo es de 99 unidades en total por pedido; al intentar añadir la número 100, se muestra un aviso para realizar otro pedido. El límite se aplica al agregar productos desde el Mercado, el detalle o el carrito. El checkout (`/checkout`) recoge teléfono y dirección de entrega, muestra el resumen y valida los datos de la cuenta y el pedido. Por ahora los precios se consideran con impuestos incluidos y el envío cuesta $0 COP. Al confirmar, el backend guarda un pedido pendiente; la pantalla `/pago/:pedidoId` ofrece simulaciones identificadas como Nequi, Bancolombia, Efecty y PSE y, al confirmar, actualiza el inventario sin conectarse a esos proveedores ni realizar cobros reales. No se solicitan claves, PIN ni datos financieros. La integración con una pasarela queda para una fase posterior.

## Servicios personalizados

La sección independiente `/servicios` ofrece estampados y cosido con imágenes locales. Cada servicio tiene una página de detalle; los clientes pueden enviar una solicitud con un mensaje obligatorio y teléfono de contacto. Las solicitudes se guardan en la base de datos y se gestionan desde «Solicitudes de servicio» en el dashboard, disponible para administradores y empleados con permiso de servicios. El administrador puede asignar permisos por módulo a cada empleado desde Usuarios. Al enviar una respuesta desde el panel, se notifica al correo de la cuenta del cliente usando la configuración SMTP del backend; el teléfono queda disponible para seguimiento manual.
