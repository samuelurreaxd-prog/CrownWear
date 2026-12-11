import { useState } from "react";
import { Link } from "react-router-dom";
import { resolverImagenProducto } from "../data/imagenesProducto";
import { useCart } from "../context/useCart";
import useCartProducts from "../hooks/useCartProducts";
import {
  contarUnidadesEnCarrito,
  MAX_PRODUCTOS_POR_PEDIDO,
} from "../utils/limitesCompra";
import AvisoLimiteCompra from "../components/AvisoLimiteCompra";

const Carrito = () => {
  const { carrito, setCarrito } = useCart();
  const [mostrarAvisoLimite, setMostrarAvisoLimite] = useState(false);
  const {
    items,
    subtotal,
    cargando,
    error,
    hayProductosNoDisponibles,
    hayPedidoSobreLimite,
  } = useCartProducts(carrito);
  const cantidadTotal = contarUnidadesEnCarrito(carrito);

  const cambiarCantidad = (producto, cantidad) => {
    const cantidadActual =
      carrito.find((item) => item.producto_id === producto.id)?.cantidad ?? 0;
    if (
      cantidad > cantidadActual &&
      cantidadTotal - cantidadActual + cantidad >
      MAX_PRODUCTOS_POR_PEDIDO
    ) {
      setMostrarAvisoLimite(true);
      return;
    }
    if (cantidad > producto.stock) return;
    setCarrito((actuales) =>
      cantidad < 1
        ? actuales.filter((item) => item.producto_id !== producto.id)
        : actuales.map((item) =>
            item.producto_id === producto.id ? { ...item, cantidad } : item,
          ),
    );
  };

  const eliminarProducto = (productoId) => {
    setCarrito((actuales) =>
      actuales.filter((item) => item.producto_id !== productoId),
    );
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-12">
      <AvisoLimiteCompra
        open={mostrarAvisoLimite}
        onClose={() => setMostrarAvisoLimite(false)}
      />
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-acento">
            CrownWear
          </p>
          <h1 className="mt-2 text-4xl text-white sm:text-5xl">Tu carrito</h1>
          <p className="mt-2 text-slate-400">
            Revisa productos y cantidades antes de continuar.
          </p>
        </div>
        <Link
          to="/mercado"
          className="rounded-lg border border-borde px-4 py-2 font-semibold text-slate-200 hover:border-acento"
        >
          Seguir explorando
        </Link>
      </header>

      {error && <p role="alert" className="mb-5 text-red-400">{error}</p>}
      {cargando && <p className="text-slate-300">Actualizando productos...</p>}

      {!cargando && !error && carrito.length === 0 && (
        <section className="rounded-xl border border-borde bg-tarjeta p-8 text-center">
          <p className="text-slate-300">Tu carrito está vacío.</p>
          <Link
            to="/mercado"
            className="mt-4 inline-block rounded-lg bg-acento px-5 py-3 font-bold text-fondo hover:bg-acento-claro"
          >
            Ir al mercado
          </Link>
        </section>
      )}

      {!cargando && !error && carrito.length > 0 && (
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
          <section aria-label="Productos en el carrito" className="space-y-4">
            {items.map((item) => (
              <article
                key={item.producto_id}
                className="grid gap-4 rounded-xl border border-borde bg-tarjeta p-4 sm:grid-cols-[9rem_1fr]"
              >
                {item.producto?.imagen ? (
                  <img
                    src={resolverImagenProducto(item.producto.imagen)}
                    alt={item.producto.nombre}
                    className="h-36 w-full rounded-lg object-cover sm:w-36"
                  />
                ) : (
                  <div className="grid h-36 place-items-center rounded-lg bg-fondo text-sm text-slate-500 sm:w-36">
                    Imagen no disponible
                  </div>
                )}

                <div className="flex flex-col justify-between gap-4">
                  {item.producto ? (
                    <>
                      <div>
                        <p className="text-xs uppercase tracking-widest text-acento">
                          {item.producto.categoria} · {item.producto.marca}
                        </p>
                        <Link
                          to={`/mercado/${item.producto.id}`}
                          className="mt-1 inline-block text-xl font-semibold text-white hover:text-acento"
                        >
                          {item.producto.nombre}
                        </Link>
                        <p className="mt-2 line-clamp-2 text-sm text-slate-400">
                          {item.producto.descripcion || "Sin descripción."}
                        </p>
                        <p className="mt-2 font-semibold text-white">
                          ${Number(item.producto.precio).toLocaleString("es-CO")} c/u
                        </p>
                        {item.cantidad > item.producto.stock && (
                          <p role="alert" className="mt-2 text-sm text-amber-300">
                            Solo quedan {item.producto.stock} unidades. Ajusta la cantidad.
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            aria-label={`Quitar una unidad de ${item.producto.nombre}`}
                            onClick={() =>
                              cambiarCantidad(item.producto, item.cantidad - 1)
                            }
                            className="grid h-9 w-9 place-items-center rounded-lg border border-borde text-white hover:border-acento"
                          >
                            −
                          </button>
                          <span aria-label="Cantidad" className="min-w-6 text-center text-white">
                            {item.cantidad}
                          </span>
                          <button
                            type="button"
                            aria-label={`Agregar una unidad de ${item.producto.nombre}`}
                            disabled={
                              item.cantidad >= item.producto.stock &&
                              cantidadTotal < MAX_PRODUCTOS_POR_PEDIDO
                            }
                            onClick={() =>
                              cambiarCantidad(item.producto, item.cantidad + 1)
                            }
                            className="grid h-9 w-9 place-items-center rounded-lg border border-borde text-white hover:border-acento disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            +
                          </button>
                        </div>
                        <p className="font-bold text-white">
                          Subtotal: ${(item.producto.precio * item.cantidad).toLocaleString("es-CO")}
                        </p>
                        <button
                          type="button"
                          onClick={() => eliminarProducto(item.producto.id)}
                          className="text-sm font-semibold text-red-300 hover:text-red-200"
                        >
                          Eliminar
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="flex h-full flex-col justify-center gap-3">
                      <p role="alert" className="text-amber-300">
                        Este producto ya no está disponible.
                      </p>
                      <button
                        type="button"
                        onClick={() => eliminarProducto(item.producto_id)}
                        className="self-start text-sm font-semibold text-red-300 hover:text-red-200"
                      >
                        Eliminar del carrito
                      </button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </section>

          <aside className="rounded-xl border border-borde bg-tarjeta p-5">
            <h2 className="text-2xl font-semibold text-white">Resumen</h2>
            <p className="mt-1 text-sm text-slate-400">
              {cantidadTotal} {cantidadTotal === 1 ? "producto" : "productos"}
            </p>
            <dl className="mt-5 space-y-3 border-t border-borde pt-4 text-sm">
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
                <dd>Sin costo</dd>
              </div>
              <div className="flex justify-between gap-4 border-t border-borde pt-4 text-lg font-bold text-white">
                <dt>Total</dt>
                <dd>${subtotal.toLocaleString("es-CO")}</dd>
              </div>
            </dl>
            {hayProductosNoDisponibles ? (
              <p className="mt-5 text-sm text-amber-300">
                Ajusta o elimina los productos no disponibles antes de continuar.
              </p>
            ) : hayPedidoSobreLimite ? (
              <p className="mt-5 text-sm text-amber-300">
                El máximo es de 99 productos en total por pedido. Retira algunos
                productos o realiza otro pedido.
              </p>
            ) : (
              <Link
                to="/checkout"
                className="mt-5 block rounded-lg bg-acento px-5 py-3 text-center font-bold text-fondo transition hover:bg-acento-claro"
              >
                Finalizar compra
              </Link>
            )}
            <p className="mt-3 text-xs text-slate-500">
              El checkout revisa tus datos; el pago se habilitará en la siguiente fase.
            </p>
          </aside>
        </div>
      )}
    </main>
  );
};

export default Carrito;
