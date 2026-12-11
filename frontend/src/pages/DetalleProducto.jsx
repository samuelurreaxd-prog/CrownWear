import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../context/auth";
import { useCart } from "../context/useCart";
import { resolverImagenProducto } from "../data/imagenesProducto";
import { apiRequest } from "../services/api";
import {
  contarUnidadesEnCarrito,
  MAX_PRODUCTOS_POR_PEDIDO,
} from "../utils/limitesCompra";
import AvisoLimiteCompra from "../components/AvisoLimiteCompra";

const DetalleProducto = () => {
  const { productoId } = useParams();
  const { usuario } = useAuth();
  const { carrito, setCarrito } = useCart();
  const [resultado, setResultado] = useState({
    productoId: "",
    producto: null,
    error: "",
  });
  const [productoConImagenFallida, setProductoConImagenFallida] = useState("");
  const [productoAgregado, setProductoAgregado] = useState("");
  const [mostrarAvisoLimite, setMostrarAvisoLimite] = useState(false);
  const esCliente = usuario?.rol === "Cliente";

  useEffect(() => {
    const controller = new AbortController();

    apiRequest(`/productos/${productoId}`, { signal: controller.signal })
      .then((resultado) => {
        if (resultado.estado !== "Activo") {
          setResultado({
            productoId,
            producto: null,
            error: "Este producto no está disponible en el mercado.",
          });
          return;
        }
        setResultado({ productoId, producto: resultado, error: "" });
      })
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          setResultado({
            productoId,
            producto: null,
            error: requestError.message,
          });
        }
      });

    return () => controller.abort();
  }, [productoId]);

  const cargando = resultado.productoId !== productoId;
  const producto = cargando ? null : resultado.producto;
  const error = cargando ? "" : resultado.error;
  const imagenFallida = productoConImagenFallida === productoId;
  const agregado = productoAgregado === productoId;
  const cantidadTotalCarrito = contarUnidadesEnCarrito(carrito);
  const cantidadEnCarrito =
    carrito.find((item) => item.producto_id === producto?.id)?.cantidad ?? 0;

  const agregarAlCarrito = () => {
    if (!producto || !esCliente) return;
    if (cantidadTotalCarrito >= MAX_PRODUCTOS_POR_PEDIDO) {
      setProductoAgregado("");
      setMostrarAvisoLimite(true);
      return;
    }
    if (cantidadEnCarrito >= producto.stock) {
      setProductoAgregado("");
      return;
    }

    setCarrito((actuales) =>
      actuales.some((item) => item.producto_id === producto.id)
        ? actuales.map((item) =>
            item.producto_id === producto.id
              ? { ...item, cantidad: item.cantidad + 1 }
              : item,
          )
        : [...actuales, { producto_id: producto.id, cantidad: 1 }],
    );
    setProductoAgregado(productoId);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-12">
      <Link
        to="/mercado"
        className="inline-flex items-center rounded-lg border border-borde px-4 py-2 font-semibold text-slate-200 transition hover:border-acento hover:text-white"
      >
        ← Volver al mercado
      </Link>
      <AvisoLimiteCompra
        open={mostrarAvisoLimite}
        onClose={() => setMostrarAvisoLimite(false)}
      />

      {cargando && (
        <p className="py-16 text-center text-slate-300">Cargando producto...</p>
      )}
      {!cargando && error && (
        <div className="py-16 text-center">
          <p role="alert" className="text-red-400">{error}</p>
          <Link
            to="/mercado"
            className="mt-4 inline-block font-semibold text-acento hover:underline"
          >
            Volver al mercado
          </Link>
        </div>
      )}

      {!cargando && producto && (
        <article className="mt-8 grid overflow-hidden rounded-2xl border border-borde bg-tarjeta md:grid-cols-2">
          <div className="min-h-80 bg-fondo">
            {producto.imagen && !imagenFallida ? (
              <img
                src={resolverImagenProducto(producto.imagen)}
                alt={producto.nombre}
                referrerPolicy="no-referrer"
                onError={() => setProductoConImagenFallida(productoId)}
                className="h-full min-h-80 w-full object-cover"
              />
            ) : (
              <div className="grid min-h-80 place-items-center px-6 text-center text-slate-500">
                {imagenFallida ? "No se pudo cargar la imagen." : "Imagen no disponible"}
              </div>
            )}
          </div>

          <div className="flex flex-col p-6 sm:p-8">
            <p className="text-sm uppercase tracking-[0.2em] text-acento">
              {producto.categoria} · {producto.marca}
            </p>
            <h1 className="mt-3 text-4xl font-semibold text-white">
              {producto.nombre}
            </h1>
            <p className="mt-5 text-3xl font-bold text-white">
              ${Number(producto.precio).toLocaleString("es-CO")}
            </p>

            <section className="mt-7">
              <h2 className="text-lg font-semibold text-white">Descripción</h2>
              <p className="mt-2 whitespace-pre-wrap text-slate-300">
                {producto.descripcion || "Este producto no tiene descripción."}
              </p>
            </section>

            <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-borde pt-5">
              <div>
                <dt className="text-sm text-slate-500">Marca</dt>
                <dd className="mt-1 font-medium text-slate-200">{producto.marca}</dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500">Disponibilidad</dt>
                <dd className="mt-1 font-medium text-slate-200">
                  {producto.stock > 0
                    ? `${producto.stock} unidades`
                    : "Agotado"}
                </dd>
              </div>
            </dl>

            {esCliente ? (
              <div className="mt-auto pt-8">
                <button
                  type="button"
                  disabled={
                    producto.stock < 1 ||
                    (
                      cantidadEnCarrito >= producto.stock &&
                      cantidadTotalCarrito < MAX_PRODUCTOS_POR_PEDIDO
                    )
                  }
                  onClick={agregarAlCarrito}
                  className="w-full rounded-lg bg-acento px-5 py-3 font-bold text-fondo transition hover:bg-acento-claro disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {producto.stock < 1
                    ? "Agotado"
                    : cantidadEnCarrito >= producto.stock
                      ? "Stock completo en el carrito"
                      : "Añadir al carrito"}
                </button>
                {agregado && (
                  <p role="status" className="mt-3 text-center text-green-400">
                    Producto añadido al carrito.
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-auto pt-8 text-sm text-slate-400">
                Solo los clientes pueden añadir productos al carrito y realizar pedidos.
              </p>
            )}
          </div>
        </article>
      )}
    </main>
  );
};

export default DetalleProducto;
