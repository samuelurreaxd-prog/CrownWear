import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/auth";
import { apiRequest } from "../services/api";

const MisPedidos = () => {
  const { usuario } = useAuth();
  const [pedidos, setPedidos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/pedidos", { user: usuario, signal: controller.signal })
      .then(setPedidos)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setError(requestError.message);
      })
      .finally(() => setCargando(false));
    return () => controller.abort();
  }, [usuario]);

  return (
    <main className="mx-auto max-w-5xl px-4 py-12">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl text-white">Mis pedidos</h1>
          <p className="mt-2 text-slate-400">
            Consulta el estado y los productos de tus pedidos.
          </p>
        </div>
        <Link
          to="/mercado"
          className="rounded-lg border border-borde px-4 py-2 font-semibold text-slate-200 hover:border-acento"
        >
          Volver al mercado
        </Link>
      </header>

      {error && <p role="alert" className="mb-4 text-red-400">{error}</p>}
      {cargando && <p className="text-slate-300">Cargando tus pedidos...</p>}
      {!cargando && !error && pedidos.length === 0 && (
        <section className="rounded-xl border border-borde bg-tarjeta p-6 text-center">
          <p className="text-slate-300">Todavía no tienes pedidos.</p>
          <Link to="/mercado" className="mt-3 inline-block font-semibold text-acento hover:underline">
            Explorar el mercado
          </Link>
        </section>
      )}

      <div className="space-y-4">
        {pedidos.map((pedido) => (
          <article
            key={pedido.id}
            className="rounded-xl border border-borde bg-tarjeta p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-2xl text-white">Pedido #{pedido.id}</h2>
                <p className="text-sm text-slate-400">
                  {new Date(`${pedido.fecha}T00:00:00`).toLocaleDateString("es-CO")}
                </p>
              </div>
              <span className="rounded-full border border-acento px-3 py-1 text-sm text-acento">
                {pedido.estado}
              </span>
            </div>
            <ul className="mt-4 space-y-2 border-t border-borde pt-4 text-sm text-slate-300">
              {pedido.items.map((item, index) => (
                <li
                  key={`${pedido.id}-${index}`}
                  className="flex justify-between gap-4"
                >
                  <span>{item.nombre} × {item.cantidad}</span>
                  <span>
                    ${(item.precio * item.cantidad).toLocaleString("es-CO")}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-right font-bold text-white">
              Total: ${pedido.items
                .reduce((total, item) => total + item.precio * item.cantidad, 0)
                .toLocaleString("es-CO")}
            </p>
          </article>
        ))}
      </div>
    </main>
  );
};

export default MisPedidos;
