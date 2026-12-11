import { useEffect, useState } from "react";
import { useAuth } from "../../context/auth";
import { apiRequest } from "../../services/api";
import DashboardAlert from "../../components/dashboard/DashboardAlert";
import BuscadorDashboard from "../../components/dashboard/BuscadorDashboard";
import { coincideTextoBusqueda } from "../../utils/busqueda";

const estadosGestionables = ["Pendiente", "En gestión", "Cerrada"];

const SolicitudesServicios = () => {
  const { usuario } = useAuth();
  const [solicitudes, setSolicitudes] = useState([]);
  const [respuestas, setRespuestas] = useState({});
  const [cargando, setCargando] = useState(true);
  const [procesandoId, setProcesandoId] = useState(null);
  const [error, setError] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const solicitudesFiltradas = solicitudes.filter((solicitud) =>
    coincideTextoBusqueda(busqueda, [
      solicitud.id,
      solicitud.servicio,
      solicitud.nombre_cliente,
      solicitud.correo,
      solicitud.telefono,
      solicitud.mensaje,
      solicitud.estado,
      solicitud.respuesta,
      solicitud.fecha,
    ]),
  );

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/solicitudes-servicio", {
      user: usuario,
      signal: controller.signal,
    })
      .then(setSolicitudes)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setError(requestError.message);
      })
      .finally(() => setCargando(false));
    return () => controller.abort();
  }, [usuario]);

  const actualizarEstado = async (solicitud, estado) => {
    setProcesandoId(solicitud.id);
    setError("");
    setConfirmacion("");
    try {
      const actualizada = await apiRequest(
        `/solicitudes-servicio/${solicitud.id}/estado`,
        {
          method: "PATCH",
          user: usuario,
          body: JSON.stringify({ estado }),
        },
      );
      setSolicitudes((actuales) =>
        actuales.map((item) => (item.id === actualizada.id ? actualizada : item)),
      );
      setConfirmacion(`Estado de la solicitud #${solicitud.id} actualizado.`);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setProcesandoId(null);
    }
  };

  const enviarRespuesta = async (event, solicitud) => {
    event.preventDefault();
    setProcesandoId(solicitud.id);
    setError("");
    setConfirmacion("");
    try {
      const actualizada = await apiRequest(
        `/solicitudes-servicio/${solicitud.id}/respuesta`,
        {
          method: "PUT",
          user: usuario,
          body: JSON.stringify({
            respuesta: (respuestas[solicitud.id] ?? "").trim(),
          }),
        },
      );
      setSolicitudes((actuales) =>
        actuales.map((item) => (item.id === actualizada.id ? actualizada : item)),
      );
      setRespuestas((actuales) => ({
        ...actuales,
        [solicitud.id]: actualizada.respuesta,
      }));
      setConfirmacion(
        `Respuesta enviada por correo a ${solicitud.correo}.`,
      );
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setProcesandoId(null);
    }
  };

  return (
    <section>
      <h2 className="mb-2 text-3xl text-white">Solicitudes de servicio</h2>
      <p className="mb-5 text-slate-400">
        Lee los mensajes de los clientes, gestiona su estado y responde por correo.
      </p>
      <div className="mb-5 rounded-xl border border-slate-600 bg-tarjeta p-4">
        <BuscadorDashboard
          valor={busqueda}
          onChange={setBusqueda}
          etiqueta="Buscar solicitudes"
          placeholder="Cliente, correo, servicio, estado o mensaje"
        />
        <p aria-live="polite" className="mt-2 text-sm text-slate-300">
          Mostrando {solicitudesFiltradas.length} de {solicitudes.length} solicitudes
        </p>
      </div>
      {error && <DashboardAlert mensaje={error} className="mb-4" />}
      {confirmacion && (
        <DashboardAlert
          tipo="success"
          mensaje={confirmacion}
          className="mb-4"
        />
      )}
      {cargando && (
        <p className="text-slate-300">Cargando solicitudes de servicio...</p>
      )}
      {!cargando && solicitudes.length === 0 && !error && (
        <p className="text-slate-400">No hay solicitudes registradas.</p>
      )}
      {!cargando && solicitudes.length > 0 && solicitudesFiltradas.length === 0 && (
        <p className="text-slate-400">
          No hay solicitudes que coincidan con la búsqueda.
        </p>
      )}

      <div className="space-y-5">
        {solicitudesFiltradas.map((solicitud) => (
          <article
            key={solicitud.id}
            className="rounded-xl border border-borde bg-tarjeta p-5"
          >
            <header className="flex flex-col justify-between gap-4 border-b border-borde pb-4 sm:flex-row sm:items-start">
              <div>
                <p className="text-xs text-slate-500">
                  Solicitud #{solicitud.id} · {solicitud.fecha}
                </p>
                <h3 className="mt-1 text-2xl font-bold text-white">
                  {solicitud.servicio}
                </h3>
                <p className="mt-2 text-slate-300">{solicitud.nombre_cliente}</p>
                <a
                  href={`mailto:${solicitud.correo}`}
                  className="block text-sm text-acento hover:underline"
                >
                  {solicitud.correo}
                </a>
                <a
                  href={`tel:${solicitud.telefono}`}
                  className="block text-sm text-slate-400 hover:text-white"
                >
                  Teléfono: {solicitud.telefono}
                </a>
              </div>
              <div className="sm:min-w-48">
                <label
                  htmlFor={`estado-solicitud-${solicitud.id}`}
                  className="mb-1 block text-sm text-slate-400"
                >
                  Estado
                </label>
                <select
                  id={`estado-solicitud-${solicitud.id}`}
                  value={solicitud.estado}
                  disabled={procesandoId === solicitud.id}
                  onChange={(event) =>
                    actualizarEstado(solicitud, event.target.value)
                  }
                  className="w-full rounded-lg border border-borde bg-fondo px-3 py-2 text-white focus:border-acento focus:outline-none disabled:opacity-60"
                >
                  {solicitud.estado === "Respondida" && (
                    <option value="Respondida" disabled>
                      Respondida
                    </option>
                  )}
                  {estadosGestionables.map((estado) => (
                    <option key={estado} value={estado}>
                      {estado}
                    </option>
                  ))}
                </select>
              </div>
            </header>

            <div className="py-4">
              <h4 className="text-sm font-semibold text-acento">
                Mensaje del cliente
              </h4>
              <p className="mt-2 whitespace-pre-wrap text-slate-300">
                {solicitud.mensaje}
              </p>
            </div>

            {solicitud.respuesta && (
              <div className="mb-4 rounded-lg border border-borde bg-fondo p-4">
                <h4 className="text-sm font-semibold text-acento">
                  Última respuesta enviada · {solicitud.respondido_en}
                </h4>
                <p className="mt-2 whitespace-pre-wrap text-slate-300">
                  {solicitud.respuesta}
                </p>
              </div>
            )}

            <form
              onSubmit={(event) => enviarRespuesta(event, solicitud)}
              className="space-y-3 border-t border-borde pt-4"
            >
              <label
                htmlFor={`respuesta-solicitud-${solicitud.id}`}
                className="block text-sm font-semibold text-white"
              >
                Responder al cliente
              </label>
              <textarea
                id={`respuesta-solicitud-${solicitud.id}`}
                value={
                  respuestas[solicitud.id] ?? solicitud.respuesta ?? ""
                }
                onChange={(event) =>
                  setRespuestas((actuales) => ({
                    ...actuales,
                    [solicitud.id]: event.target.value,
                  }))
                }
                minLength={1}
                maxLength={5000}
                rows={4}
                required
                placeholder="Escribe una respuesta. Se enviará al correo del cliente."
                className="w-full resize-y rounded-lg border border-borde bg-fondo px-3 py-2 text-white placeholder-slate-500 focus:border-acento focus:outline-none"
              />
              <button
                type="submit"
                disabled={
                  procesandoId === solicitud.id ||
                  !(respuestas[solicitud.id] ?? solicitud.respuesta ?? "").trim()
                }
                className="rounded-lg bg-acento px-5 py-3 font-bold text-fondo transition hover:bg-acento-claro disabled:cursor-not-allowed disabled:opacity-50"
              >
                {procesandoId === solicitud.id
                  ? "Procesando..."
                  : "Guardar y notificar por correo"}
              </button>
            </form>
          </article>
        ))}
      </div>
    </section>
  );
};

export default SolicitudesServicios;
