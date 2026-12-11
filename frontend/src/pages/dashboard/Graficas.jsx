import { useEffect, useState } from "react";
import { useAuth } from "../../context/auth";
import { apiRequest } from "../../services/api";
import DashboardAlert from "../../components/dashboard/DashboardAlert";

const formatoCompacto = new Intl.NumberFormat("es-CO", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const formatoCOP = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

const Graficas = () => {
  const { usuario } = useAuth();
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/dashboard/graficas", {
      user: usuario,
      signal: controller.signal,
    })
      .then(setDatos)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setError(requestError.message);
      })
      .finally(() => setCargando(false));
    return () => controller.abort();
  }, [usuario]);

  const maximoMensual = Math.max(
    0,
    ...(datos?.ventas_por_mes.map((mes) => mes.total) ?? []),
  );
  const maximoCategoria = Math.max(
    0,
    ...(datos?.unidades_por_categoria.map((item) => item.unidades) ?? []),
  );
  const hayVentas = (datos?.ventas_por_mes ?? []).some((mes) => mes.total > 0);

  return (
    <section>
      <h2 className="mb-2 text-3xl text-white">Gráficas</h2>
      <p className="mb-5 text-slate-400">
        Ventas aprobadas y unidades vendidas durante los últimos 12 meses.
      </p>
      {error && <DashboardAlert mensaje={error} className="mb-4" />}
      {cargando && <p className="text-slate-300">Cargando gráficas...</p>}
      {!cargando && datos && (
        <>
          {!hayVentas && (
            <p className="mb-5 rounded-lg border border-borde bg-tarjeta p-4 text-slate-300">
              No hay ventas aprobadas en los últimos 12 meses.
            </p>
          )}
          <div className="grid gap-6 xl:grid-cols-2">
            <article className="min-w-0 rounded-xl border border-borde bg-tarjeta p-5">
              <h3 className="text-xl font-bold text-white">Ventas por mes</h3>
              <p className="mt-1 text-sm text-slate-400">
                Ingresos de pagos aprobados, en pesos colombianos.
              </p>
              <div
                role="img"
                aria-label="Gráfica de barras con ingresos mensuales en pesos colombianos"
                className="dashboard-chart-scroll mt-5 overflow-x-auto pb-2"
              >
                <div className="grid min-w-[700px] grid-cols-12 items-end gap-3">
                  {datos.ventas_por_mes.map((mes) => {
                    const porcentaje =
                      maximoMensual > 0 ? (mes.total / maximoMensual) * 100 : 0;
                    return (
                      <div
                        key={`${mes.anio}-${mes.mes}`}
                        className="flex min-w-0 flex-col items-center"
                        title={`${mes.etiqueta}: ${formatoCOP.format(mes.total)}`}
                      >
                        <span className="h-5 max-w-full truncate text-xs text-slate-300">
                          {formatoCompacto.format(mes.total)}
                        </span>
                        <div className="mt-2 flex h-44 w-full items-end rounded-t bg-fondo">
                          <div
                            className="w-full rounded-t bg-acento transition-[height]"
                            style={{ height: `${porcentaje}%` }}
                          />
                        </div>
                        <span className="mt-2 text-center text-[11px] text-slate-400">
                          {mes.etiqueta}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </article>

            <article className="rounded-xl border border-borde bg-tarjeta p-5">
              <h3 className="text-xl font-bold text-white">
                Unidades vendidas por categoría
              </h3>
              <p className="mt-1 text-sm text-slate-400">
                Comparación dinámica de prendas en pedidos con pago aprobado.
              </p>
              <div
                role="img"
                aria-label="Comparación horizontal de buzos y chaquetas vendidos"
                className="mt-8 space-y-7"
              >
                {datos.unidades_por_categoria.map((item) => {
                  const porcentaje =
                    maximoCategoria > 0
                      ? (item.unidades / maximoCategoria) * 100
                      : 0;
                  return (
                    <div key={item.categoria}>
                      <div className="mb-2 flex items-center justify-between gap-4">
                        <span className="font-semibold text-white">
                          {item.categoria}
                        </span>
                        <span className="text-sm text-slate-300">
                          {item.unidades} {item.unidades === 1 ? "unidad" : "unidades"}
                        </span>
                      </div>
                      <div className="h-5 overflow-hidden rounded-full bg-fondo">
                        <div
                          className="h-full rounded-full bg-acento transition-[width]"
                          style={{ width: `${porcentaje}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </article>
          </div>
        </>
      )}
    </section>
  );
};

export default Graficas;
