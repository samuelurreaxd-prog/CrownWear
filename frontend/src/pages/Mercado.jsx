import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/auth";
import { useCart } from "../context/useCart";
import { apiRequest } from "../services/api";
import { resolverImagenProducto } from "../data/imagenesProducto";
import { normalizarTextoBusqueda } from "../utils/busqueda";
import {
  contarUnidadesEnCarrito,
  MAX_PRODUCTOS_POR_PEDIDO,
} from "../utils/limitesCompra";
import AvisoLimiteCompra from "../components/AvisoLimiteCompra";

const Mercado = () => {
  const { usuario } = useAuth();
  const { carrito, setCarrito } = useCart();
  const [productos, setProductos] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [categoriaFiltro, setCategoriaFiltro] = useState("Todas");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [imagenesFallidas, setImagenesFallidas] = useState([]);
  const [mostrarAvisoLimite, setMostrarAvisoLimite] = useState(false);
  const esCliente = usuario?.rol === "Cliente";
  const terminoBusqueda = normalizarTextoBusqueda(busqueda);
  const productosFiltrados = productos.filter((producto) => {
    const coincideCategoria =
      categoriaFiltro === "Todas" || producto.categoria === categoriaFiltro;
    const coincideBusqueda = [
      producto.id,
      producto.nombre,
      producto.categoria,
      producto.marca,
      producto.descripcion,
    ].some((campo) =>
      normalizarTextoBusqueda(campo).includes(terminoBusqueda),
    );
    return coincideCategoria && coincideBusqueda;
  });

  useEffect(() => {
    const controller = new AbortController();

    apiRequest("/productos?solo_activos=true", { signal: controller.signal })
      .then(setProductos)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setError(requestError.message);
      })
      .finally(() => setCargando(false));

    return () => controller.abort();
  }, []);

  const agregarAlCarrito = (producto) => {
    setError("");
    if (contarUnidadesEnCarrito(carrito) >= MAX_PRODUCTOS_POR_PEDIDO) {
      setMostrarAvisoLimite(true);
      return;
    }

    const existente = carrito.find((item) => item.producto_id === producto.id);
    if ((existente?.cantidad ?? 0) >= producto.stock) {
      setError(`No hay más unidades disponibles de ${producto.nombre}.`);
      return;
    }

    setCarrito((actuales) =>
      existente
        ? actuales.map((item) =>
            item.producto_id === producto.id
              ? { ...item, cantidad: item.cantidad + 1 }
              : item,
          )
        : [...actuales, { producto_id: producto.id, cantidad: 1 }],
    );
  };

  const totalCarrito = carrito.reduce((total, item) => {
    const producto = productos.find((actual) => actual.id === item.producto_id);
    return total + (producto ? producto.precio * item.cantidad : 0);
  }, 0);
  const cantidadTotalCarrito = contarUnidadesEnCarrito(carrito);
  const cantidadEnCarrito = (productoId) =>
    carrito.find((item) => item.producto_id === productoId)?.cantidad ?? 0;

  return (
    <main className="mx-auto max-w-6xl px-4 py-12">
      <header className="mb-8 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-acento">
          CrownWear
        </p>
        <h1 className="mt-2 text-5xl text-white sm:text-6xl">Mercado</h1>
        <p className="mt-2 text-slate-400">Explora nuestra colección disponible.</p>
        {esCliente && (
          <Link
            to="/mis-pedidos"
            className="mt-4 inline-block font-semibold text-acento hover:underline"
          >
            Consultar mis pedidos
          </Link>
        )}
      </header>

      {error && <p role="alert" className="mb-4 text-center text-red-400">{error}</p>}
      <AvisoLimiteCompra
        open={mostrarAvisoLimite}
        onClose={() => setMostrarAvisoLimite(false)}
      />
      {esCliente && (
        <section className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-borde bg-tarjeta p-5">
          <div>
            <h2 className="text-2xl text-white">Tu carrito</h2>
            <p className="mt-1 text-slate-400">
              {cantidadTotalCarrito} {cantidadTotalCarrito === 1 ? "producto" : "productos"}
              {" · "}Subtotal: ${totalCarrito.toLocaleString("es-CO")}
            </p>
          </div>
          <Link
            to="/carrito"
            className="rounded-lg bg-acento px-5 py-3 font-bold text-fondo transition hover:bg-acento-claro"
          >
            Ver carrito
          </Link>
        </section>
      )}

      {!usuario && (
        <p className="mb-6 text-center text-sm text-slate-400">
          <Link to="/login" className="font-semibold text-acento hover:underline">
            Inicia sesión
          </Link>{" "}
          para agregar productos al carrito y realizar un pedido.
        </p>
      )}
      {usuario && !esCliente && (
        <p className="mb-6 text-center text-sm text-slate-400">
          Solo las cuentas de cliente pueden realizar pedidos.
        </p>
      )}

      <section
        aria-label="Buscar y filtrar productos"
        className="mb-8 rounded-xl border-2 border-slate-600 bg-tarjeta p-4 sm:p-5"
      >
        <label className="block text-left text-sm font-semibold text-slate-100">
          Buscar productos
          <input
            type="search"
            value={busqueda}
            onChange={(event) => setBusqueda(event.target.value)}
            placeholder="Nombre, categoría, marca o descripción"
            className="mt-2 block w-full rounded-lg border-2 border-slate-500 bg-fondo px-4 py-3 text-base text-white placeholder:text-slate-300 focus:border-acento focus:outline-none focus:ring-2 focus:ring-acento/30"
          />
        </label>
        <div className="mt-4">
          <p className="mb-2 text-sm font-semibold text-slate-200">
            Filtrar por tipo de producto
          </p>
          <div className="flex flex-wrap gap-2">
            {["Todas", "Buzos", "Chaquetas"].map((categoria) => (
              <button
                key={categoria}
                type="button"
                aria-pressed={categoriaFiltro === categoria}
                onClick={() => setCategoriaFiltro(categoria)}
                className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                  categoriaFiltro === categoria
                    ? "border-acento bg-acento text-fondo"
                    : "border-slate-500 bg-fondo text-slate-200 hover:border-acento"
                }`}
              >
                {categoria === "Todas" ? "Todos" : categoria}
              </button>
            ))}
          </div>
        </div>
        <p aria-live="polite" className="mt-3 text-sm text-slate-300">
          Mostrando {productosFiltrados.length} de {productos.length} productos
        </p>
      </section>

      {cargando && <p className="text-center text-slate-300">Cargando productos...</p>}
      {!cargando && !error && productos.length === 0 && (
        <p className="text-center text-slate-400">Aún no hay productos disponibles.</p>
      )}
      {!cargando && productos.length > 0 && productosFiltrados.length === 0 && (
        <p className="mb-6 text-center text-slate-400">
          No hay productos que coincidan con la búsqueda y el filtro seleccionados.
        </p>
      )}

      <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {productosFiltrados.map((producto) => (
          <article
            key={producto.id}
            className="overflow-hidden rounded-xl border border-borde bg-tarjeta"
          >
            {producto.imagen && !imagenesFallidas.includes(producto.id) ? (
              <img
                src={resolverImagenProducto(producto.imagen)}
                alt={producto.nombre}
                referrerPolicy="no-referrer"
                onError={() =>
                  setImagenesFallidas((actuales) =>
                    actuales.includes(producto.id) ? actuales : [...actuales, producto.id],
                  )
                }
                className="h-64 w-full object-cover"
              />
            ) : (
              <div className="grid h-64 place-items-center bg-fondo px-6 text-center text-sm text-slate-500">
                {producto.imagen
                  ? "No se pudo cargar la imagen del producto."
                  : "Imagen no disponible"}
              </div>
            )}
            <div className="p-5">
              <p className="text-xs text-slate-500">Producto #{producto.id}</p>
              <p className="text-xs uppercase tracking-widest text-acento">
                {producto.categoria} · {producto.marca}
              </p>
              <h2 className="mt-2 text-3xl text-white">{producto.nombre}</h2>
              {producto.descripcion && (
                <p className="mt-2 text-sm text-slate-400">{producto.descripcion}</p>
              )}
              <p className="mt-4 text-xl font-bold text-white">
                ${Number(producto.precio).toLocaleString("es-CO")}
              </p>
              <p className="mt-1 text-sm text-slate-400">
                {producto.stock > 0 ? `${producto.stock} disponibles` : "Agotado"}
              </p>
              <Link
                to={`/mercado/${producto.id}`}
                className="mt-4 block w-full rounded-lg border border-acento px-4 py-2 text-center font-bold text-acento transition hover:bg-acento hover:text-fondo"
              >
                Ver
              </Link>
              {esCliente && (
                <button
                  type="button"
                  disabled={
                    producto.stock < 1 ||
                    (
                      cantidadEnCarrito(producto.id) >= producto.stock &&
                      cantidadTotalCarrito < MAX_PRODUCTOS_POR_PEDIDO
                    )
                  }
                  onClick={() => agregarAlCarrito(producto)}
                  className="mt-2 w-full rounded-lg bg-acento px-4 py-2 font-bold text-fondo transition hover:bg-acento-claro disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {producto.stock < 1
                    ? "Agotado"
                    : cantidadEnCarrito(producto.id) >= producto.stock
                      ? "Stock completo en el carrito"
                      : "Agregar al carrito"}
                </button>
              )}
            </div>
          </article>
        ))}
      </section>
    </main>
  );
};

export default Mercado;
