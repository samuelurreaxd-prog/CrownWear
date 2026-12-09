import { useEffect, useState } from "react";
import { useAuth } from "../../context/auth";
import { apiRequest } from "../../services/api";
import ConfirmacionEliminacion from "../../components/dashboard/ConfirmacionEliminacion";
import DashboardAlert from "../../components/dashboard/DashboardAlert";
import ProductoFormModal from "../../components/dashboard/ProductoFormModal";
import useFormValidation from "../../hooks/useFormValidation";
import { normalizarTextoBusqueda } from "../../utils/busqueda";

const formularioVacio = {
  nombre: "",
  categoria: "Buzos",
  marca: "",
  descripcion: "",
  precio: "",
  stock: "",
  imagen: "",
};

const Productos = () => {
  const { usuario } = useAuth();
  const [productos, setProductos] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [categoriaFiltro, setCategoriaFiltro] = useState("Todas");
  const [formulario, setFormulario] = useState(formularioVacio);
  const [productoEditado, setProductoEditado] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [errorImagen, setErrorImagen] = useState(false);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [productoPorEliminar, setProductoPorEliminar] = useState(null);
  const { erroresCampos, validarFormulario, actualizarErrorCampo, limpiarErrores } =
    useFormValidation();
  const puedeGestionarProductos = ["Administrador", "Empleado"].includes(usuario.rol);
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
      producto.estado,
    ].some((campo) =>
      normalizarTextoBusqueda(campo).includes(terminoBusqueda),
    );
    return coincideCategoria && coincideBusqueda;
  });

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/productos", { signal: controller.signal })
      .then(setProductos)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setError(requestError.message);
      })
      .finally(() => setCargando(false));
    return () => controller.abort();
  }, []);

  const actualizarCampo = (event) => {
    const campo = event.target;
    const { name, value } = campo;
    setFormulario((actual) => ({ ...actual, [name]: value }));
    actualizarErrorCampo(campo);
    if (name === "imagen") setErrorImagen(false);
  };

  const limpiarFormulario = () => {
    setFormulario(formularioVacio);
    setProductoEditado(null);
    setErrorImagen(false);
    limpiarErrores();
  };

  const cerrarFormulario = () => {
    limpiarFormulario();
    setError("");
    setModalAbierto(false);
  };

  const guardarProducto = async (event) => {
    event.preventDefault();
    setError("");
    setMensaje("");
    if (!validarFormulario(event.currentTarget)) {
      return;
    }
    setGuardando(true);
    const datos = {
      ...formulario,
      precio: Number(formulario.precio),
      stock: Number(formulario.stock),
    };

    try {
      const producto = await apiRequest(
        productoEditado ? `/productos/${productoEditado.id}` : "/productos",
        {
          method: productoEditado ? "PUT" : "POST",
          user: usuario,
          body: JSON.stringify(datos),
        },
      );
      setProductos((actuales) =>
        productoEditado
          ? actuales.map((item) => (item.id === producto.id ? producto : item))
          : [...actuales, producto],
      );
      setMensaje(productoEditado ? "Producto actualizado." : "Producto creado.");
      cerrarFormulario();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setGuardando(false);
    }
  };

  const editarProducto = (producto) => {
    setProductoEditado(producto);
    setErrorImagen(false);
    limpiarErrores();
    setFormulario({
      nombre: producto.nombre,
      categoria: producto.categoria,
      marca: producto.marca,
      descripcion: producto.descripcion,
      precio: String(producto.precio),
      stock: String(producto.stock),
      imagen: producto.imagen,
    });
    setMensaje("");
    setError("");
    setModalAbierto(true);
  };

  const cambiarEstado = async (producto) => {
    setError("");
    setMensaje("");
    const estado = producto.estado === "Activo" ? "Inactivo" : "Activo";
    try {
      const actualizado = await apiRequest(`/productos/${producto.id}/estado`, {
        method: "PATCH",
        user: usuario,
        body: JSON.stringify({ estado }),
      });
      setProductos((actuales) =>
        actuales.map((item) => (item.id === actualizado.id ? actualizado : item)),
      );
      setMensaje(`Producto ${estado.toLowerCase()}.`);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const eliminarProducto = async () => {
    const producto = productoPorEliminar;
    if (!producto) return;
    setProductoPorEliminar(null);
    setError("");
    setMensaje("");
    try {
      await apiRequest(`/productos/${producto.id}`, {
        method: "DELETE",
        user: usuario,
      });
      setProductos((actuales) => actuales.filter((item) => item.id !== producto.id));
      setMensaje("Producto eliminado.");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-3xl text-white">Productos</h2>
        {puedeGestionarProductos && (
          <button
            type="button"
            onClick={() => {
              limpiarFormulario();
              setError("");
              setMensaje("");
              setModalAbierto(true);
            }}
            className="rounded-lg bg-acento px-4 py-2 font-bold text-fondo hover:bg-acento-claro"
          >
            + Agregar producto
          </button>
        )}
      </div>
      <div className="mb-5 grid gap-4 rounded-xl border border-slate-600 bg-tarjeta p-4 sm:grid-cols-[minmax(0,1fr)_13rem]">
        <label className="block text-sm font-semibold text-slate-200">
          Buscar productos
          <input
            type="search"
            value={busqueda}
            onChange={(event) => setBusqueda(event.target.value)}
            placeholder="Nombre, categoría, marca o descripción"
            aria-label="Buscar productos"
            className="mt-2 block w-full rounded-lg border-2 border-slate-500 bg-fondo px-4 py-3 text-base text-white placeholder:text-slate-300 focus:border-acento focus:outline-none focus:ring-2 focus:ring-acento/30"
          />
        </label>
        <label className="block text-sm font-semibold text-slate-200">
          Filtrar por categoría
          <select
            value={categoriaFiltro}
            onChange={(event) => setCategoriaFiltro(event.target.value)}
            className="mt-2 block w-full rounded-lg border-2 border-slate-500 bg-fondo px-3 py-3 text-base text-white focus:border-acento focus:outline-none focus:ring-2 focus:ring-acento/30"
          >
            <option value="Todas">Todas las categorías</option>
            <option value="Buzos">Buzos</option>
            <option value="Chaquetas">Chaquetas</option>
          </select>
        </label>
        <p
          aria-live="polite"
          className="text-sm text-slate-300 sm:col-span-2"
        >
          Mostrando {productosFiltrados.length} de {productos.length} productos
        </p>
      </div>
      {!modalAbierto && error && (
        <DashboardAlert mensaje={error} className="mb-4" />
      )}
      {mensaje && (
        <DashboardAlert tipo="success" mensaje={mensaje} className="mb-4" />
      )}

      <ConfirmacionEliminacion
        open={Boolean(productoPorEliminar)}
        onClose={() => setProductoPorEliminar(null)}
        onConfirm={eliminarProducto}
        elemento={productoPorEliminar ? `el producto "${productoPorEliminar.nombre}"` : ""}
      />

      <ProductoFormModal
        open={modalAbierto}
        onClose={cerrarFormulario}
        productoEditado={productoEditado}
        formulario={formulario}
        onChange={actualizarCampo}
        onSubmit={guardarProducto}
        guardando={guardando}
        error={error}
        erroresCampos={erroresCampos}
        errorImagen={errorImagen}
        onErrorImagen={() => setErrorImagen(true)}
      />

      {cargando && <p className="text-slate-300">Cargando productos...</p>}
      {!cargando && productos.length === 0 && !error && (
        <p className="text-slate-400">No hay productos registrados.</p>
      )}
      {!cargando && productos.length > 0 && productosFiltrados.length === 0 && (
        <p className="text-slate-400">
          No hay productos que coincidan con la búsqueda y categoría seleccionadas.
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {productosFiltrados.map((producto) => (
          <article
            key={producto.id}
            className="flex flex-col justify-between gap-4 rounded-xl border border-borde bg-tarjeta p-5 sm:flex-row sm:items-center"
          >
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xl font-bold text-white">{producto.nombre}</h3>
                <span className="text-xs text-slate-500">ID #{producto.id}</span>
                <span
                  className={`rounded-full px-2 py-1 text-xs ${
                    producto.estado === "Activo"
                      ? "bg-green-950 text-green-300"
                      : "bg-zinc-800 text-slate-400"
                  }`}
                >
                  {producto.estado}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-400">
                {producto.categoria} · {producto.marca} · ${Number(producto.precio).toLocaleString("es-CO")}
              </p>
              <p className="mt-1 text-sm text-slate-400">Stock: {producto.stock}</p>
              {producto.descripcion && (
                <p className="mt-2 text-sm text-slate-400">{producto.descripcion}</p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => cambiarEstado(producto)}
                className="rounded-lg border border-borde px-3 py-2 text-sm text-slate-200 hover:border-acento"
              >
                {producto.estado === "Activo" ? "Desactivar" : "Activar"}
              </button>
              <button
                type="button"
                onClick={() => editarProducto(producto)}
                className="rounded-lg border border-borde px-3 py-2 text-sm text-slate-200 hover:border-acento"
              >
                Editar
              </button>
              <button
                type="button"
                onClick={() => setProductoPorEliminar(producto)}
                className="rounded-lg border border-red-900 px-3 py-2 text-sm text-red-300 hover:bg-red-950"
              >
                Eliminar
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};

export default Productos;
