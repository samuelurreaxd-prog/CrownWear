import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../context/auth";
import { apiRequest } from "../services/api";
import { resolverImagenServicio } from "../data/servicios";

const DetalleServicio = () => {
  const { servicioId } = useParams();
  const { usuario } = useAuth();
  const [servicio, setServicio] = useState(null);
  const [servicioIdCargado, setServicioIdCargado] = useState(null);
  const [cargandoServicio, setCargandoServicio] = useState(true);
  const [errorServicio, setErrorServicio] = useState(null);
  const [telefono, setTelefono] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [error, setError] = useState("");

  const id = Number(servicioId);
  const idValido = Number.isInteger(id) && id > 0;
  const servicioActual = servicioIdCargado === id ? servicio : null;
  const errorCarga = errorServicio?.id === id
    ? errorServicio.mensaje
    : !idValido
      ? "Servicio no encontrado."
      : "";

  useEffect(() => {
    if (!idValido) return undefined;
    const controller = new AbortController();
    apiRequest(`/servicios/${id}`, { signal: controller.signal })
      .then((servicioCargado) => {
        setServicio(servicioCargado);
        setServicioIdCargado(id);
        setErrorServicio(null);
      })
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          setErrorServicio({ id, mensaje: requestError.message });
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setCargandoServicio(false);
      });
    return () => controller.abort();
  }, [id, idValido]);

  const esCliente = usuario?.rol === "Cliente";

  const enviarSolicitud = async (event) => {
    event.preventDefault();
    setError("");
    setEnviado(false);
    setEnviando(true);
    try {
      await apiRequest("/solicitudes-servicio", {
        method: "POST",
        user: usuario,
        body: JSON.stringify({
          servicio_id: servicioActual.id,
          telefono: telefono.trim(),
          mensaje: mensaje.trim(),
        }),
      });
      setEnviado(true);
      setError("");
      setTelefono("");
      setMensaje("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-12">
      <Link
        to="/servicios"
        className="font-semibold text-acento hover:underline"
      >
        ← Volver a servicios
      </Link>

      {idValido && !errorCarga && (cargandoServicio || !servicioActual) && (
        <p className="mt-5 text-slate-300">Cargando servicio...</p>
      )}
      {errorCarga && (
        <p role="alert" className="mt-5 text-red-400">
          {errorCarga}
        </p>
      )}

      {servicioActual && (
      <article className="mt-5 overflow-hidden rounded-xl border border-borde bg-tarjeta">
        {servicioActual.imagen && (
          <img
            src={resolverImagenServicio(servicioActual.imagen)}
            alt={`Servicio de ${servicioActual.nombre.toLowerCase()}`}
            className="max-h-[28rem] w-full object-cover"
          />
        )}
        <div className="p-6 sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-acento">
            Servicio CrownWear
          </p>
          <h1 className="mt-2 text-4xl text-white sm:text-5xl">
            {servicioActual.nombre}
          </h1>
          <p className="mt-4 leading-relaxed text-slate-300">
            {servicioActual.descripcion}
          </p>

          {esCliente ? (
            <form
              onSubmit={enviarSolicitud}
              className="mt-8 space-y-4 rounded-xl border border-borde bg-fondo p-5"
            >
              <h2 className="text-2xl text-white">Cuéntanos qué necesitas</h2>
              <p className="text-sm text-slate-400">
                Te contactaremos al correo de tu cuenta y al teléfono que indiques.
              </p>
              <div>
                <label
                  htmlFor="correo-solicitud"
                  className="mb-1 block text-sm font-medium text-slate-300"
                >
                  Correo electrónico
                </label>
                <input
                  id="correo-solicitud"
                  type="email"
                  value={usuario.correo}
                  readOnly
                  className="w-full rounded-lg border border-borde bg-tarjeta px-3 py-2 text-slate-400"
                />
              </div>
              <div>
                <label
                  htmlFor="telefono-solicitud"
                  className="mb-1 block text-sm font-medium text-slate-300"
                >
                  Número de contacto
                </label>
                <input
                  id="telefono-solicitud"
                  type="tel"
                  value={telefono}
                  onChange={(event) => setTelefono(event.target.value)}
                  placeholder="+57 300 000 0000"
                  minLength={7}
                  maxLength={30}
                  required
                  className="w-full rounded-lg border border-borde bg-tarjeta px-3 py-2 text-white placeholder-slate-500 focus:border-acento focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="mensaje-solicitud"
                  className="mb-1 block text-sm font-medium text-slate-300"
                >
                  Mensaje obligatorio
                </label>
                <textarea
                  id="mensaje-solicitud"
                  value={mensaje}
                  onChange={(event) => setMensaje(event.target.value)}
                  placeholder="Describe cómo quieres el servicio..."
                  minLength={5}
                  maxLength={5000}
                  rows={6}
                  required
                  className="w-full resize-y rounded-lg border border-borde bg-tarjeta px-3 py-2 text-white placeholder-slate-500 focus:border-acento focus:outline-none"
                />
                <p className="mt-1 text-right text-xs text-slate-500">
                  {mensaje.length}/5000
                </p>
              </div>
              <button
                type="submit"
                disabled={enviando}
                className="w-full rounded-lg bg-acento px-5 py-3 font-bold text-fondo transition hover:bg-acento-claro disabled:cursor-wait disabled:opacity-60 sm:w-auto"
              >
                {enviando ? "Enviando..." : "Enviar solicitud"}
              </button>
              {error && (
                <p role="alert" className="text-sm text-red-400">
                  {error}
                </p>
              )}
              {enviado && (
                <p role="status" className="text-sm text-green-400">
                  Recibimos tu solicitud. El equipo la revisará y se comunicará
                  contigo.
                </p>
              )}
            </form>
          ) : (
            <div className="mt-8 rounded-xl border border-borde bg-fondo p-5">
              <p className="text-slate-300">
                Inicia sesión con una cuenta de cliente para enviar tu solicitud.
              </p>
              <Link
                to="/login"
                className="mt-4 inline-block rounded-lg bg-acento px-5 py-3 font-bold text-fondo transition hover:bg-acento-claro"
              >
                Iniciar sesión
              </Link>
            </div>
          )}
        </div>
      </article>
      )}
    </main>
  );
};

export default DetalleServicio;
