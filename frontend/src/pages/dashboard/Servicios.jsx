import { useEffect, useState } from "react";
import { useAuth } from "../../context/auth";
import { apiRequest } from "../../services/api";
import ConfirmacionEliminacion from "../../components/dashboard/ConfirmacionEliminacion";
import DashboardAlert from "../../components/dashboard/DashboardAlert";
import Modal from "../../components/dashboard/Modal";
import { normalizarTextoBusqueda } from "../../utils/busqueda";

const formularioVacio = {
  nombre: "",
  resumen: "",
  descripcion: "",
  imagen: "",
};

const Servicios = () => {
  const { usuario } = useAuth();
  const [servicios, setServicios] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [formulario, setFormulario] = useState(formularioVacio);
  const [servicioEditado, setServicioEditado] = useState(null);
  const [formularioAbierto, setFormularioAbierto] = useState(false);
  const [servicioPorDesactivar, setServicioPorDesactivar] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const terminoBusqueda = normalizarTextoBusqueda(busqueda);
  const serviciosFiltrados = servicios.filter((servicio) =>
    [
      servicio.id,
      servicio.nombre,
      servicio.resumen,
      servicio.descripcion,
      servicio.estado,
    ].some((campo) =>
      normalizarTextoBusqueda(campo).includes(terminoBusqueda),
    ),
  );

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/servicios?solo_activos=false", {
      user: usuario,
      signal: controller.signal,
    })
      .then(setServicios)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setError(requestError.message);
      })
      .finally(() => setCargando(false));
    return () => controller.abort();
  }, [usuario]);

  const cambiarCampo = (event) => {
    setFormulario((actual) => ({
      ...actual,
      [event.target.name]: event.target.value,
    }));
  };

  const cancelarEdicion = () => {
    setFormulario(formularioVacio);
    setServicioEditado(null);
    setFormularioAbierto(false);
    setError("");
  };

  const guardarServicio = async (event) => {
    event.preventDefault();
    setError("");
    setMensaje("");
    setGuardando(true);
    try {
      const actualizado = await apiRequest(
        servicioEditado ? `/servicios/${servicioEditado.id}` : "/servicios",
        {
          method: servicioEditado ? "PUT" : "POST",
          user: usuario,
          body: JSON.stringify({
            ...formulario,
            nombre: formulario.nombre.trim(),
            resumen: formulario.resumen.trim(),
            descripcion: formulario.descripcion.trim(),
            imagen: formulario.imagen.trim(),
          }),
        },
      );
      setServicios((actuales) =>
        servicioEditado
          ? actuales.map((item) =>
              item.id === actualizado.id ? actualizado : item,
            )
          : [...actuales, actualizado],
      );
      setMensaje(
        servicioEditado ? "Servicio actualizado." : "Servicio creado.",
      );
      cancelarEdicion();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setGuardando(false);
    }
  };

  const cambiarEstado = async (servicio) => {
    setError("");
    setMensaje("");
    const estado = servicio.estado === "Activo" ? "Inactivo" : "Activo";
    try {
      const actualizado = await apiRequest(
        `/servicios/${servicio.id}/estado`,
        {
          method: "PATCH",
          user: usuario,
          body: JSON.stringify({ estado }),
        },
      );
      setServicios((actuales) =>
        actuales.map((item) =>
          item.id === actualizado.id ? actualizado : item,
        ),
      );
      setMensaje(`Servicio ${estado.toLowerCase()}.`);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const desactivarServicio = async () => {
    const servicio = servicioPorDesactivar;
    if (!servicio) return;
    setServicioPorDesactivar(null);
    setError("");
    setMensaje("");
    try {
      await apiRequest(`/servicios/${servicio.id}`, {
        method: "DELETE",
        user: usuario,
      });
      setServicios((actuales) =>
        actuales.map((item) =>
          item.id === servicio.id ? { ...item, estado: "Inactivo" } : item,
        ),
      );
      setMensaje("Servicio desactivado; su historial se conserva.");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <section>
      <h2 className="mb-2 text-3xl text-white">Servicios</h2>
      <p className="mb-5 text-slate-400">
        Administra las ofertas visibles en la página de servicios.
      </p>
      <div className="mb-5 grid gap-3 rounded-xl border border-slate-600 bg-tarjeta p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <label className="block text-sm font-semibold text-slate-200">
          Buscar servicios
          <input
            type="search"
            value={busqueda}
            onChange={(event) => setBusqueda(event.target.value)}
            placeholder="Nombre, resumen o descripción"
            aria-label="Buscar servicios"
            className="mt-2 block w-full rounded-lg border-2 border-slate-500 bg-fondo px-4 py-3 text-base text-white placeholder:text-slate-300 focus:border-acento focus:outline-none focus:ring-2 focus:ring-acento/30"
          />
        </label>
        <span
          aria-live="polite"
          className="text-sm text-slate-300 sm:pb-3"
        >
          Mostrando {serviciosFiltrados.length} de {servicios.length} servicios
        </span>
        <button
          type="button"
          onClick={() => {
            cancelarEdicion();
            setMensaje("");
            setFormularioAbierto(true);
          }}
          className="rounded-lg bg-acento px-4 py-3 font-bold text-fondo hover:bg-acento-claro sm:col-start-2"
        >
          + Crear servicio
        </button>
      </div>
      {!formularioAbierto && error && (
        <DashboardAlert mensaje={error} className="mb-4" />
      )}
      {mensaje && (
        <DashboardAlert tipo="success" mensaje={mensaje} className="mb-4" />
      )}

      <Modal
        open={formularioAbierto}
        onClose={cancelarEdicion}
        title={servicioEditado ? "Editar servicio" : "Crear servicio"}
      >
        <form onSubmit={guardarServicio} className="grid gap-4">
          {error && <DashboardAlert mensaje={error} />}
          <label className="text-sm text-slate-300">
            Nombre
            <input
              name="nombre"
              value={formulario.nombre}
              onChange={cambiarCampo}
              minLength={2}
              maxLength={100}
              required
              className="mt-1 w-full rounded-lg border border-borde bg-fondo px-3 py-2 text-white"
            />
          </label>
          <label className="text-sm text-slate-300">
            Resumen
            <input
              name="resumen"
              value={formulario.resumen}
              onChange={cambiarCampo}
              minLength={5}
              maxLength={300}
              required
              className="mt-1 w-full rounded-lg border border-borde bg-fondo px-3 py-2 text-white"
            />
          </label>
          <label className="text-sm text-slate-300">
            Descripción
            <textarea
              name="descripcion"
              value={formulario.descripcion}
              onChange={cambiarCampo}
              minLength={5}
              maxLength={5000}
              rows={4}
              required
              className="mt-1 w-full resize-y rounded-lg border border-borde bg-fondo px-3 py-2 text-white"
            />
          </label>
          <label className="text-sm text-slate-300">
            Imagen local (servicio1 o servicio2) o URL
            <input
              name="imagen"
              value={formulario.imagen}
              onChange={cambiarCampo}
              maxLength={1000}
              className="mt-1 w-full rounded-lg border border-borde bg-fondo px-3 py-2 text-white"
            />
          </label>
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={guardando}
              className="rounded-lg bg-acento px-5 py-3 font-bold text-fondo hover:bg-acento-claro disabled:opacity-50"
            >
              {guardando
                ? "Guardando..."
                : servicioEditado
                  ? "Guardar cambios"
                  : "Crear servicio"}
            </button>
            <button
              type="button"
              onClick={cancelarEdicion}
              className="rounded-lg border border-borde px-5 py-3 font-semibold text-slate-200"
            >
              Cancelar
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmacionEliminacion
        open={Boolean(servicioPorDesactivar)}
        onClose={() => setServicioPorDesactivar(null)}
        onConfirm={desactivarServicio}
        elemento={servicioPorDesactivar?.nombre ?? ""}
      />

      {cargando && <p className="text-slate-300">Cargando servicios...</p>}
      {!cargando && servicios.length === 0 && !error && (
        <p className="text-slate-400">No hay servicios registrados.</p>
      )}
      {!cargando && servicios.length > 0 && serviciosFiltrados.length === 0 && (
        <p className="text-slate-400">
          No hay servicios que coincidan con la búsqueda.
        </p>
      )}
      <div className="space-y-4">
        {serviciosFiltrados.map((servicio) => (
          <article
            key={servicio.id}
            className="flex flex-col justify-between gap-4 rounded-xl border border-borde bg-tarjeta p-5 sm:flex-row sm:items-start"
          >
            <div className="min-w-0">
              <span
                className={`rounded-full px-2 py-1 text-xs font-semibold ${
                  servicio.estado === "Activo"
                    ? "bg-green-500/10 text-green-300"
                    : "bg-red-500/10 text-red-300"
                }`}
              >
                {servicio.estado}
              </span>
              <h3 className="mt-3 text-2xl font-bold text-white">
                {servicio.nombre}
              </h3>
              <p className="mt-1 text-slate-300">{servicio.resumen}</p>
              <p className="mt-2 whitespace-pre-wrap text-sm text-slate-400">
                {servicio.descripcion}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setServicioEditado(servicio);
                  setFormulario({
                    nombre: servicio.nombre,
                    resumen: servicio.resumen,
                    descripcion: servicio.descripcion,
                    imagen: servicio.imagen,
                  });
                  setFormularioAbierto(true);
                  setMensaje("");
                  setError("");
                }}
                className="rounded-lg border border-borde px-3 py-2 text-sm text-slate-200 hover:border-acento"
              >
                Editar
              </button>
              <button
                type="button"
                onClick={() => cambiarEstado(servicio)}
                className="rounded-lg border border-borde px-3 py-2 text-sm text-slate-200 hover:border-acento"
              >
                {servicio.estado === "Activo" ? "Desactivar" : "Activar"}
              </button>
              {servicio.estado === "Activo" && (
                <button
                  type="button"
                  onClick={() => setServicioPorDesactivar(servicio)}
                  className="rounded-lg border border-red-900 px-3 py-2 text-sm text-red-300 hover:bg-red-950"
                >
                  Retirar
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};

export default Servicios;
