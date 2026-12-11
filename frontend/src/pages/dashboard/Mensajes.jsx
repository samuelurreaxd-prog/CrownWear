import { useEffect, useState } from "react";
import { useAuth } from "../../context/auth";
import { apiRequest } from "../../services/api";
import ConfirmacionEliminacion from "../../components/dashboard/ConfirmacionEliminacion";
import DashboardAlert from "../../components/dashboard/DashboardAlert";
import BuscadorDashboard from "../../components/dashboard/BuscadorDashboard";
import { coincideTextoBusqueda } from "../../utils/busqueda";

const Mensajes = () => {
  const { usuario } = useAuth();
  const [mensajes, setMensajes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [mensajeEstado, setMensajeEstado] = useState("");
  const [mensajePorEliminar, setMensajePorEliminar] = useState(null);
  const [busqueda, setBusqueda] = useState("");
  const mensajesFiltrados = mensajes.filter((mensaje) =>
    coincideTextoBusqueda(busqueda, [
      mensaje.id,
      mensaje.nombre,
      mensaje.correo,
      mensaje.telefono,
      mensaje.asunto,
      mensaje.mensaje,
      mensaje.fecha,
    ]),
  );

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/mensajes", { user: usuario, signal: controller.signal })
      .then(setMensajes)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setError(requestError.message);
      })
      .finally(() => setCargando(false));
    return () => controller.abort();
  }, [usuario]);

  const eliminarMensaje = async () => {
    const mensaje = mensajePorEliminar;
    if (!mensaje) return;
    setMensajePorEliminar(null);
    setError("");
    setMensajeEstado("");
    try {
      await apiRequest(`/mensajes/${mensaje.id}`, {
        method: "DELETE",
        user: usuario,
      });
      setMensajes((actuales) =>
        actuales.filter((item) => item.id !== mensaje.id),
      );
      setMensajeEstado("Mensaje eliminado.");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <section>
      <h2 className="mb-5 text-3xl text-white">Mensajes de contacto</h2>
      <div className="mb-5 rounded-xl border border-slate-600 bg-tarjeta p-4">
        <BuscadorDashboard
          valor={busqueda}
          onChange={setBusqueda}
          etiqueta="Buscar mensajes"
          placeholder="Nombre, correo, asunto o contenido"
        />
        <p aria-live="polite" className="mt-2 text-sm text-slate-300">
          Mostrando {mensajesFiltrados.length} de {mensajes.length} mensajes
        </p>
      </div>
      {error && <DashboardAlert mensaje={error} className="mb-4" />}
      {mensajeEstado && (
        <DashboardAlert
          tipo="success"
          mensaje={mensajeEstado}
          className="mb-4"
        />
      )}
      <ConfirmacionEliminacion
        open={Boolean(mensajePorEliminar)}
        onClose={() => setMensajePorEliminar(null)}
        onConfirm={eliminarMensaje}
        elemento={mensajePorEliminar ? `el mensaje de ${mensajePorEliminar.nombre}` : ""}
      />
      {cargando && <p className="text-slate-300">Cargando mensajes...</p>}
      {!cargando && mensajes.length === 0 && !error && (
        <p className="text-slate-400">No hay mensajes registrados.</p>
      )}
      {!cargando && mensajes.length > 0 && mensajesFiltrados.length === 0 && (
        <p className="text-slate-400">No hay mensajes que coincidan con la búsqueda.</p>
      )}
      <div className="space-y-4">
        {mensajesFiltrados.map((mensaje) => (
          <article
            key={mensaje.id}
            className="rounded-xl border border-borde bg-tarjeta p-5"
          >
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
              <div>
                <h3 className="text-lg font-bold text-white">{mensaje.nombre}</h3>
                <p className="text-sm text-slate-400">{mensaje.correo}</p>
                {mensaje.telefono && (
                  <p className="mt-1 text-sm text-slate-300">
                    Teléfono: {mensaje.telefono}
                  </p>
                )}
                {mensaje.asunto && (
                  <p className="mt-2 font-semibold text-acento">{mensaje.asunto}</p>
                )}
                <p className="mt-1 text-xs text-slate-500">
                  Mensaje #{mensaje.id} · {mensaje.fecha}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMensajePorEliminar(mensaje)}
                className="rounded-lg border border-red-900 px-3 py-2 text-sm text-red-300 hover:bg-red-950"
              >
                Eliminar mensaje
              </button>
            </div>
            <p className="mt-4 whitespace-pre-wrap border-t border-borde pt-3 text-slate-300">
              {mensaje.mensaje}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
};

export default Mensajes;
