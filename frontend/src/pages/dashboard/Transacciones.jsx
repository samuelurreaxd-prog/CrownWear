import { useEffect, useState } from "react";
import { useAuth } from "../../context/auth";
import { apiRequest } from "../../services/api";
import DashboardAlert from "../../components/dashboard/DashboardAlert";
import BuscadorDashboard from "../../components/dashboard/BuscadorDashboard";
import { coincideTextoBusqueda } from "../../utils/busqueda";

const Transacciones = () => {
  const { usuario } = useAuth();
  const [transacciones, setTransacciones] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const transaccionesFiltradas = transacciones.filter((transaccion) =>
    coincideTextoBusqueda(busqueda, [
      transaccion.id,
      transaccion.pago_id,
      transaccion.referencia,
      transaccion.proveedor,
      transaccion.estado,
      transaccion.detalle,
      transaccion.fecha,
      transaccion.pago.pedido_id,
      transaccion.pago.metodo,
      transaccion.pago.monto,
      transaccion.cliente.nombre,
      transaccion.cliente.apellido,
      transaccion.cliente.correo,
    ]),
  );

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/transacciones", {
      user: usuario,
      signal: controller.signal,
    })
      .then(setTransacciones)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setError(requestError.message);
      })
      .finally(() => setCargando(false));
    return () => controller.abort();
  }, [usuario]);

  return (
    <section>
      <h2 className="mb-2 text-3xl text-white">Transacciones</h2>
      <p className="mb-5 text-slate-400">
        Historial de pagos de prueba. Ninguna transacción representa un cobro real.
      </p>
      <div className="mb-5 rounded-xl border border-slate-600 bg-tarjeta p-4">
        <BuscadorDashboard
          valor={busqueda}
          onChange={setBusqueda}
          etiqueta="Buscar transacciones"
          placeholder="Cliente, correo, referencia, pedido o estado"
        />
        <p aria-live="polite" className="mt-2 text-sm text-slate-300">
          Mostrando {transaccionesFiltradas.length} de {transacciones.length} transacciones
        </p>
      </div>
      {error && <DashboardAlert mensaje={error} className="mb-4" />}
      {cargando && <p className="text-slate-300">Cargando transacciones...</p>}
      {!cargando && transacciones.length === 0 && !error && (
        <p className="text-slate-400">Todavía no hay transacciones registradas.</p>
      )}
      {!cargando && transacciones.length > 0 && transaccionesFiltradas.length === 0 && (
        <p className="text-slate-400">
          No hay transacciones que coincidan con la búsqueda.
        </p>
      )}
      <div className="space-y-4">
        {transaccionesFiltradas.map((transaccion) => (
          <article
            key={transaccion.id}
            className="rounded-xl border border-borde bg-tarjeta p-5"
          >
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
              <div>
                <p className="text-xs text-slate-500">
                  Transacción #{transaccion.id} · {transaccion.fecha}
                </p>
                <h3 className="mt-1 break-all text-lg font-bold text-white">
                  {transaccion.referencia}
                </h3>
                <p className="mt-1 text-sm text-slate-400">
                  Pedido #{transaccion.pago.pedido_id} ·{" "}
                  {transaccion.pago.metodo} · {transaccion.proveedor}
                </p>
                <p className="mt-1 text-sm text-slate-300">
                  Cliente: {transaccion.cliente.nombre} {transaccion.cliente.apellido}
                  {" · "}
                  {transaccion.cliente.correo}
                </p>
              </div>
              <span className="self-start rounded-full border border-green-500/30 bg-green-500/10 px-3 py-1 text-sm font-semibold text-green-300">
                {transaccion.estado}
              </span>
            </div>
            <p className="mt-4 border-t border-borde pt-3 text-lg font-bold text-white">
              ${Number(transaccion.pago.monto).toLocaleString("es-CO")} COP
            </p>
            <p className="mt-1 text-xs text-slate-500">{transaccion.detalle}</p>
          </article>
        ))}
      </div>
    </section>
  );
};

export default Transacciones;
