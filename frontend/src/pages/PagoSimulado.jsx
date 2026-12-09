import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { useAuth } from "../context/auth";
import { useCart } from "../context/useCart";
import MetodoPagoSelector from "../components/MetodoPagoSelector";
import { apiRequest } from "../services/api";
import { METODOS_PAGO } from "../data/metodosPago";

const moneda = (valor) => `$${Number(valor).toLocaleString("es-CO")} COP`;

const PagoSimulado = () => {
  const { pedidoId } = useParams();
  const location = useLocation();
  const { usuario } = useAuth();
  const { setCarrito } = useCart();
  const metodoInicial = METODOS_PAGO.some(
    (metodo) => metodo.id === location.state?.metodoPago,
  )
    ? location.state.metodoPago
    : "Nequi";
  const [pedido, setPedido] = useState(null);
  const [pedidoIdCargado, setPedidoIdCargado] = useState(null);
  const [transaccion, setTransaccion] = useState(null);
  const [metodoPago, setMetodoPago] = useState(metodoInicial);
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState("");
  const id = Number(pedidoId);
  const idValido = Number.isInteger(id) && id > 0;
  const errorVisible = error?.pedidoId === id
    ? error.mensaje
    : !idValido
      ? "El número de pedido no es válido."
      : "";

  useEffect(() => {
    const controller = new AbortController();
    if (!idValido) {
      return () => controller.abort();
    }

    apiRequest(`/pedidos/${id}`, {
      user: usuario,
      signal: controller.signal,
    })
      .then(async (pedidoActual) => {
        setPedido(pedidoActual);
        setError(null);
        setTransaccion(null);
        if (pedidoActual.estado !== "Pendiente de pago") {
          const transaccionActual = await apiRequest(
            `/transacciones/pedido/${id}`,
            { user: usuario, signal: controller.signal },
          );
          setTransaccion(transaccionActual);
          setCarrito([]);
        }
        setPedidoIdCargado(id);
      })
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          setError({ pedidoId: id, mensaje: requestError.message });
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setCargando(false);
      });
    return () => controller.abort();
  }, [id, idValido, usuario, setCarrito]);

  const confirmarPago = async () => {
    if (!pedido || procesando) return;
    setError(null);
    setProcesando(true);
    try {
      const resultado = await apiRequest("/transacciones", {
        method: "POST",
        user: usuario,
        body: JSON.stringify({
          pedido_id: pedido.id,
          metodo: metodoPago,
        }),
      });
      setTransaccion(resultado);
      setPedido((actual) => ({ ...actual, estado: "En proceso" }));
      setCarrito([]);
    } catch (requestError) {
      setError({ pedidoId: id, mensaje: requestError.message });
    } finally {
      setProcesando(false);
    }
  };

  if (idValido && !errorVisible && (cargando || pedidoIdCargado !== id)) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center text-slate-300">
        Cargando información del pedido...
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <header className="mb-8 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-acento">
          CrownWear · Entorno de prueba
        </p>
        <h1 className="mt-2 text-4xl text-white sm:text-5xl">
          {transaccion ? "Pago simulado" : "Confirmación de pago"}
        </h1>
      </header>

      {errorVisible && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-red-500/30 bg-red-950/40 p-4 text-red-200"
        >
          {errorVisible}
          <Link to="/carrito" className="ml-2 font-semibold underline">
            Revisar carrito
          </Link>
        </div>
      )}

      {pedido && pedidoIdCargado === id && (
        <section className="rounded-2xl border border-borde bg-tarjeta p-6 sm:p-8">
          {transaccion ? (
            <div className="text-center">
              <span
                aria-hidden="true"
                className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-green-500/10 text-3xl text-green-300"
              >
                ✓
              </span>
              <h2 className="mt-4 text-3xl font-bold text-white">
                Transacción aprobada
              </h2>
              <p className="mt-2 text-slate-300">
                Tu pedido #{pedido.id} está en proceso.
              </p>
              <div className="mt-6 rounded-xl border border-borde bg-fondo p-4 text-left">
                <p className="text-xs uppercase tracking-widest text-slate-500">
                  Referencia de prueba
                </p>
                <p className="mt-1 break-all font-mono text-lg text-white">
                  {transaccion.referencia}
                </p>
                <p className="mt-3 text-sm text-slate-400">
                  Método: {transaccion.pago.metodo} · Monto simulado:{" "}
                  {moneda(transaccion.pago.monto)}
                </p>
              </div>
              <p className="mt-5 rounded-lg border border-amber-500/30 bg-amber-950/30 p-3 text-sm text-amber-200">
                Este pago se registró únicamente para pruebas. No se realizó
                ningún cobro ni se usaron datos bancarios.
              </p>
              <Link
                to="/mis-pedidos"
                className="mt-6 inline-block rounded-lg bg-acento px-5 py-3 font-bold text-fondo hover:bg-acento-claro"
              >
                Ver mis pedidos
              </Link>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-borde pb-4">
                <div>
                  <p className="text-sm text-slate-400">Pedido #{pedido.id}</p>
                  <h2 className="mt-1 text-2xl font-bold text-white">
                    Resumen de compra
                  </h2>
                </div>
                <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-sm text-amber-200">
                  Pendiente de pago
                </span>
              </div>
              <ul className="divide-y divide-borde">
                {pedido.items.map((item, index) => (
                  <li
                    key={`${item.producto_id ?? item.nombre}-${index}`}
                    className="flex justify-between gap-4 py-4 text-slate-300"
                  >
                    <span>
                      {item.nombre} × {item.cantidad}
                    </span>
                    <span>
                      {moneda(item.precio * item.cantidad)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="border-t border-borde pt-4">
                <p className="flex justify-between text-lg font-bold text-white">
                  <span>Total simulado</span>
                  <span>{moneda(pedido.total)}</span>
                </p>
                <p className="mt-2 text-sm text-slate-400">
                  Entrega: {pedido.direccion}, {pedido.ciudad},{" "}
                  {pedido.departamento}
                </p>
              </div>
              <MetodoPagoSelector
                metodoSeleccionado={metodoPago}
                onChange={setMetodoPago}
                disabled={procesando}
              />
              <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-950/20 p-4">
                <span aria-hidden="true" className="text-amber-300">ⓘ</span>
                <p className="text-sm leading-relaxed text-amber-100">
                  Esta tienda está en modo de demostración. Estos métodos no
                  están conectados a sus proveedores: no ingreses claves, PIN,
                  números de cuenta ni datos de tarjeta. Al confirmar se
                  aprobará una transacción de prueba y se actualizará el
                  inventario, sin realizar cobros reales.
                </p>
              </div>
              <button
                type="button"
                onClick={confirmarPago}
                disabled={procesando}
                className="mt-6 w-full rounded-lg bg-acento px-5 py-3 font-bold text-fondo transition hover:bg-acento-claro disabled:cursor-wait disabled:opacity-50"
              >
                {procesando
                  ? `Procesando ${metodoPago}...`
                  : `Simular pago con ${metodoPago} · ${moneda(pedido.total)}`}
              </button>
              <Link
                to="/carrito"
                className="mt-4 block text-center text-sm font-semibold text-slate-400 hover:text-white"
              >
                Volver al carrito
              </Link>
            </>
          )}
        </section>
      )}
    </main>
  );
};

export default PagoSimulado;
