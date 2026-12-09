import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../services/api";
import { resolverImagenServicio } from "../data/servicios";
import { normalizarTextoBusqueda } from "../utils/busqueda";

const Servicios = () => {
  const [servicios, setServicios] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const terminoBusqueda = normalizarTextoBusqueda(busqueda);
  const serviciosFiltrados = servicios.filter((servicio) =>
    [servicio.id, servicio.nombre, servicio.resumen, servicio.descripcion].some(
      (campo) => normalizarTextoBusqueda(campo).includes(terminoBusqueda),
    ),
  );

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/servicios", { signal: controller.signal })
      .then(setServicios)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setError(requestError.message);
      })
      .finally(() => setCargando(false));
    return () => controller.abort();
  }, []);

  return (
    <main className="mx-auto max-w-6xl px-4 py-12">
      <header className="mb-10 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-acento">
          CrownWear
        </p>
        <h1 className="mt-2 text-5xl text-white sm:text-6xl">Servicios</h1>
        <p className="mt-3 text-slate-400">
          Cuéntanos qué necesitas y nuestro equipo revisará tu solicitud.
        </p>
      </header>

      <section
        aria-label="Buscar servicios"
        className="mb-8 rounded-xl border-2 border-slate-600 bg-tarjeta p-4 sm:p-5"
      >
        <label className="block text-left text-sm font-semibold text-slate-100">
          Buscar servicios
          <input
            type="search"
            value={busqueda}
            onChange={(event) => setBusqueda(event.target.value)}
            placeholder="Nombre o descripción del servicio"
            className="mt-2 block w-full rounded-lg border-2 border-slate-500 bg-fondo px-4 py-3 text-base text-white placeholder:text-slate-300 focus:border-acento focus:outline-none focus:ring-2 focus:ring-acento/30"
          />
        </label>
        <p aria-live="polite" className="mt-3 text-sm text-slate-300">
          Mostrando {serviciosFiltrados.length} de {servicios.length} servicios
        </p>
      </section>

      {cargando && (
        <p className="text-center text-slate-300">Cargando servicios...</p>
      )}
      {error && (
        <p role="alert" className="mb-6 text-center text-red-400">
          {error}
        </p>
      )}
      {!cargando && !error && servicios.length === 0 && (
        <p className="text-center text-slate-400">
          No hay servicios disponibles en este momento.
        </p>
      )}
      {!cargando && servicios.length > 0 && serviciosFiltrados.length === 0 && (
        <p className="mb-6 text-center text-slate-400">
          No hay servicios que coincidan con tu búsqueda.
        </p>
      )}

      <section className="grid gap-6 md:grid-cols-2">
        {serviciosFiltrados.map((servicio) => (
          <article
            key={servicio.id}
            className="overflow-hidden rounded-xl border border-borde bg-tarjeta"
          >
            {servicio.imagen && (
              <img
                src={resolverImagenServicio(servicio.imagen)}
                alt={`Servicio de ${servicio.nombre.toLowerCase()}`}
                className="h-72 w-full object-cover"
              />
            )}
            <div className="p-6">
              <h2 className="text-3xl text-white">{servicio.nombre}</h2>
              <p className="mt-2 text-slate-400">{servicio.resumen}</p>
              <Link
                to={`/servicios/${servicio.id}`}
                className="mt-5 block w-full rounded-lg border border-acento px-4 py-3 text-center font-bold text-acento transition hover:bg-acento hover:text-fondo"
              >
                Ver
              </Link>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
};

export default Servicios;
