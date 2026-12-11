import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/auth";
import { useCart } from "../context/useCart";
import { apiRequest } from "../services/api";
import { resolverImagenProducto } from "../data/imagenesProducto";
import MetodoPagoSelector from "../components/MetodoPagoSelector";
import useCartProducts from "../hooks/useCartProducts";
import useFormValidation from "../hooks/useFormValidation";

const Checkout = () => {
  const { usuario } = useAuth();
  const { carrito } = useCart();
  const navigate = useNavigate();
  const {
    items,
    subtotal,
    cargando,
    error: errorProductos,
    hayProductosNoDisponibles,
    hayPedidoSobreLimite,
  } = useCartProducts(carrito);
  const [formulario, setFormulario] = useState({
    telefono: "",
    direccion: "",
    ciudad: "",
    departamento: "",
  });
  const [metodoPago, setMetodoPago] = useState("Nequi");
  const [errorPedido, setErrorPedido] = useState("");
  const [creandoPedido, setCreandoPedido] = useState(false);
  const { erroresCampos, validarFormulario, actualizarErrorCampo } =
    useFormValidation();

  const actualizarCampo = (event) => {
    setFormulario((actual) => ({
      ...actual,
      [event.target.name]: event.target.value,
    }));
    actualizarErrorCampo(event.target);
  };

  const continuarAlPago = async (event) => {
    event.preventDefault();
    setErrorPedido("");
    if (
      !validarFormulario(event.currentTarget) ||
      carrito.length === 0 ||
      hayProductosNoDisponibles ||
      hayPedidoSobreLimite ||
      cargando ||
      errorProductos
    ) {
      return;
    }
    setCreandoPedido(true);
    try {
      const pedido = await apiRequest("/pedidos", {
        method: "POST",
        user: usuario,
        body: JSON.stringify({
          items: carrito.map(({ producto_id, cantidad }) => ({
            producto_id,
            cantidad,
          })),
          ...formulario,
        }),
      });
      navigate(`/pago/${pedido.id}`, { state: { metodoPago } });
    } catch (requestError) {
      setErrorPedido(requestError.message);
    } finally {
      setCreandoPedido(false);
    }
  };

  const nombreCompleto = `${usuario.nombre} ${usuario.apellido}`;

  return (
    <main className="mx-auto max-w-6xl px-4 py-12">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-acento">
            CrownWear
          </p>
          <h1 className="mt-2 text-4xl text-white sm:text-5xl">Checkout</h1>
          <p className="mt-2 text-slate-400">
            Verifica tus datos y el resumen antes de continuar al pago.
          </p>
        </div>
        <Link
          to="/carrito"
          className="rounded-lg border border-borde px-4 py-2 font-semibold text-slate-200 hover:border-acento"
        >
          Volver al carrito
        </Link>
      </header>

      {carrito.length === 0 && !cargando ? (
        <section className="rounded-xl border border-borde bg-tarjeta p-8 text-center">
          <p className="text-slate-300">No hay productos para finalizar la compra.</p>
          <Link
            to="/mercado"
            className="mt-4 inline-block font-semibold text-acento hover:underline"
          >
            Ir al mercado
          </Link>
        </section>
      ) : (
        <>
          {errorProductos && (
            <p role="alert" className="mb-5 text-red-400">{errorProductos}</p>
          )}
          {cargando && (
            <p className="mb-5 text-slate-300">Verificando disponibilidad...</p>
          )}
          {hayProductosNoDisponibles && !cargando && (
            <p role="alert" className="mb-5 text-amber-300">
              Hay productos sin disponibilidad suficiente. Vuelve al carrito para ajustarlos.
            </p>
          )}
          {hayPedidoSobreLimite && !cargando && (
            <p role="alert" className="mb-5 text-amber-300">
              El máximo es de 99 productos en total por pedido. Vuelve al carrito para ajustarlo.
            </p>
          )}

          <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
            <form
              noValidate
              onSubmit={continuarAlPago}
              className="grid gap-5 rounded-xl border border-borde bg-tarjeta p-5 sm:grid-cols-2 sm:p-6"
            >
              <div className="sm:col-span-2">
                <h2 className="text-2xl font-semibold text-white">
                  Información del cliente
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Nombre y correo asociados a tu cuenta.
                </p>
              </div>
              <label className="text-sm text-slate-300">
                Nombre completo
                <input
                  value={nombreCompleto}
                  readOnly
                  autoComplete="name"
                  className="mt-1 w-full rounded-lg border border-borde bg-fondo px-3 py-2 text-white"
                />
              </label>
              <label className="text-sm text-slate-300">
                Correo electrónico
                <input
                  type="email"
                  value={usuario.correo}
                  readOnly
                  autoComplete="email"
                  className="mt-1 w-full rounded-lg border border-borde bg-fondo px-3 py-2 text-white"
                />
              </label>

              <MetodoPagoSelector
                metodoSeleccionado={metodoPago}
                onChange={setMetodoPago}
                disabled={creandoPedido}
              />

              <div className="border-t border-borde pt-5 sm:col-span-2">
                <h2 className="text-2xl font-semibold text-white">
                  Datos de entrega
                </h2>
              </div>
              <label className="text-sm text-slate-300">
                Número de contacto
                <input
                  name="telefono"
                  type="tel"
                  value={formulario.telefono}
                  onChange={actualizarCampo}
                  minLength={7}
                  maxLength={30}
                  pattern="[0-9+()\\-\\s]{7,30}"
                  autoComplete="tel"
                  required
                  aria-invalid={Boolean(erroresCampos.telefono)}
                  aria-describedby={erroresCampos.telefono ? "telefono-error" : undefined}
                  className={`mt-1 w-full rounded-lg border bg-fondo px-3 py-2 text-white ${
                    erroresCampos.telefono ? "border-red-500" : "border-borde"
                  }`}
                />
                {erroresCampos.telefono && (
                  <span id="telefono-error" className="mt-1 block text-xs text-red-400">
                    {erroresCampos.telefono}
                  </span>
                )}
              </label>
              <label className="text-sm text-slate-300 sm:col-span-2">
                Dirección de entrega
                <input
                  name="direccion"
                  value={formulario.direccion}
                  onChange={actualizarCampo}
                  minLength={5}
                  maxLength={200}
                  autoComplete="street-address"
                  required
                  aria-invalid={Boolean(erroresCampos.direccion)}
                  aria-describedby={erroresCampos.direccion ? "direccion-error" : undefined}
                  className={`mt-1 w-full rounded-lg border bg-fondo px-3 py-2 text-white ${
                    erroresCampos.direccion ? "border-red-500" : "border-borde"
                  }`}
                />
                {erroresCampos.direccion && (
                  <span id="direccion-error" className="mt-1 block text-xs text-red-400">
                    {erroresCampos.direccion}
                  </span>
                )}
              </label>
              <label className="text-sm text-slate-300">
                Ciudad
                <input
                  name="ciudad"
                  value={formulario.ciudad}
                  onChange={actualizarCampo}
                  minLength={2}
                  maxLength={100}
                  autoComplete="address-level2"
                  required
                  aria-invalid={Boolean(erroresCampos.ciudad)}
                  aria-describedby={erroresCampos.ciudad ? "ciudad-error" : undefined}
                  className={`mt-1 w-full rounded-lg border bg-fondo px-3 py-2 text-white ${
                    erroresCampos.ciudad ? "border-red-500" : "border-borde"
                  }`}
                />
                {erroresCampos.ciudad && (
                  <span id="ciudad-error" className="mt-1 block text-xs text-red-400">
                    {erroresCampos.ciudad}
                  </span>
                )}
              </label>
              <label className="text-sm text-slate-300">
                Departamento
                <input
                  name="departamento"
                  value={formulario.departamento}
                  onChange={actualizarCampo}
                  minLength={2}
                  maxLength={100}
                  autoComplete="address-level1"
                  required
                  aria-invalid={Boolean(erroresCampos.departamento)}
                  aria-describedby={erroresCampos.departamento ? "departamento-error" : undefined}
                  className={`mt-1 w-full rounded-lg border bg-fondo px-3 py-2 text-white ${
                    erroresCampos.departamento ? "border-red-500" : "border-borde"
                  }`}
                />
                {erroresCampos.departamento && (
                  <span id="departamento-error" className="mt-1 block text-xs text-red-400">
                    {erroresCampos.departamento}
                  </span>
                )}
              </label>
              <button
                type="submit"
                disabled={
                  creandoPedido ||
                  cargando ||
                  Boolean(errorProductos) ||
                  hayProductosNoDisponibles ||
                  hayPedidoSobreLimite ||
                  carrito.length === 0
                }
                className="rounded-lg bg-acento px-5 py-3 font-bold text-fondo transition hover:bg-acento-claro disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2 sm:justify-self-start"
              >
                {creandoPedido ? "Creando pedido..." : "Continuar al pago simulado"}
              </button>
              {errorPedido && (
                <p role="alert" className="text-red-400 sm:col-span-2">
                  {errorPedido}
                </p>
              )}
              <p className="text-xs text-amber-300 sm:col-span-2">
                Los métodos disponibles son demostrativos; no se solicitan
                claves, PIN ni datos financieros y no se realizan cobros reales.
              </p>
            </form>

            <aside className="rounded-xl border border-borde bg-tarjeta p-5">
              <h2 className="text-2xl font-semibold text-white">Resumen del pedido</h2>
              <ul className="mt-4 divide-y divide-borde">
                {items.map((item) => (
                  <li
                    key={item.producto_id}
                    className="flex gap-3 py-3"
                  >
                    {item.producto?.imagen ? (
                      <img
                        src={resolverImagenProducto(item.producto.imagen)}
                        alt={item.producto.nombre}
                        className="h-16 w-16 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="grid h-16 w-16 shrink-0 place-items-center rounded-lg bg-fondo text-xs text-slate-500">
                        Sin foto
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-white">
                        {item.producto?.nombre ?? "Producto no disponible"}
                      </p>
                      <p className="text-sm text-slate-400">
                        Cantidad: {item.cantidad}
                      </p>
                      {item.producto && (
                        <p className="text-sm text-slate-300">
                          ${(item.producto.precio * item.cantidad).toLocaleString("es-CO")}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
              <dl className="mt-3 space-y-3 border-t border-borde pt-4 text-sm">
                <div className="flex justify-between gap-4 text-slate-300">
                  <dt>Subtotal</dt>
                  <dd>${subtotal.toLocaleString("es-CO")}</dd>
                </div>
                <div className="flex justify-between gap-4 text-slate-300">
                  <dt>Impuestos</dt>
                  <dd>Incluidos</dd>
                </div>
                <div className="flex justify-between gap-4 text-slate-300">
                  <dt>Envío</dt>
                  <dd>$0</dd>
                </div>
                <div className="flex justify-between gap-4 border-t border-borde pt-4 text-lg font-bold text-white">
                  <dt>Total</dt>
                  <dd>${subtotal.toLocaleString("es-CO")}</dd>
                </div>
              </dl>
              <p className="mt-4 text-xs text-slate-500">
                El valor del envío está configurado temporalmente en $0 COP.
              </p>
            </aside>
          </div>
        </>
      )}
    </main>
  );
};

export default Checkout;
