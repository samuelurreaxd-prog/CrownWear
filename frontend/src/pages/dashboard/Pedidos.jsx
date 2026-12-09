import { useEffect, useState } from "react";
import { useAuth } from "../../context/auth";
import { apiRequest } from "../../services/api";
import ConfirmacionEliminacion from "../../components/dashboard/ConfirmacionEliminacion";
import DashboardAlert from "../../components/dashboard/DashboardAlert";

const estados = ["Realizado", "En proceso", "Entrega"];

const Pedidos = () => {
  const { usuario } = useAuth();
  const [pedidos, setPedidos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [pedidoPorEliminar, setPedidoPorEliminar] = useState(null);
  const esAdministrador = usuario.rol === "Administrador";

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

  const cambiarEstado = async (pedido, estado) => {
    setError("");
    setMensaje("");
    try {
      const actualizado = await apiRequest(`/pedidos/${pedido.id}/estado`, {
        method: "PATCH",
        user: usuario,
        body: JSON.stringify({ estado }),
      });
      setPedidos((actuales) =>
        actuales.map((item) => (item.id === actualizado.id ? actualizado : item)),
      );
      setMensaje(`Estado del pedido #${pedido.id} actualizado.`);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const eliminarPedido = async () => {
    const pedido = pedidoPorEliminar;
    if (!pedido) return;
    setPedidoPorEliminar(null);
    setError("");
    setMensaje("");
    try {
      await apiRequest(`/pedidos/${pedido.id}`, {
        method: "DELETE",
        user: usuario,
      });
      setPedidos((actuales) => actuales.filter((item) => item.id !== pedido.id));
      setMensaje(`Pedido #${pedido.id} eliminado.`);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <section>
      <h2 className="mb-5 text-3xl text-white">Pedidos</h2>
      {error && <DashboardAlert mensaje={error} className="mb-4" />}
      {mensaje && (
        <DashboardAlert tipo="success" mensaje={mensaje} className="mb-4" />
      )}
      <ConfirmacionEliminacion
        open={Boolean(pedidoPorEliminar)}
        onClose={() => setPedidoPorEliminar(null)}
        onConfirm={eliminarPedido}
        elemento={pedidoPorEliminar ? `el pedido #${pedidoPorEliminar.id}` : ""}
      />
      {cargando && <p className="text-slate-300">Cargando pedidos...</p>}
      {!cargando && pedidos.length === 0 && !error && (
        <p className="text-slate-400">No hay pedidos registrados.</p>
      )}

      <div className="space-y-4">
        {pedidos.map((pedido) => (
          <article
            key={pedido.id}
            className="rounded-xl border border-borde bg-tarjeta p-5"
          >
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-xl font-bold text-white">Pedido #{pedido.id}</h3>
                <p className="text-sm text-slate-400">
                  Cliente #{pedido.cliente_id} · {pedido.fecha}
                </p>
              </div>
              <label className="text-sm text-slate-300">
                Estado
                <select
                  value={pedido.estado}
                  onChange={(event) => cambiarEstado(pedido, event.target.value)}
                  className="ml-2 rounded-lg border border-borde bg-fondo px-3 py-2 text-white"
                >
                  {estados.map((estado) => (
                    <option key={estado} value={estado}>{estado}</option>
                  ))}
                </select>
              </label>
            </div>
            {esAdministrador && (
              <button
                type="button"
                onClick={() => setPedidoPorEliminar(pedido)}
                className="mt-4 rounded-lg border border-red-900 px-3 py-2 text-sm text-red-300 hover:bg-red-950"
              >
                Eliminar pedido
              </button>
            )}
            <ul className="mt-4 space-y-1 border-t border-borde pt-3 text-sm text-slate-300">
              {pedido.items.map((item, index) => (
                <li key={`${pedido.id}-${index}`} className="flex justify-between gap-4">
                  <span>{item.nombre} × {item.cantidad}</span>
                  <span>${(item.precio * item.cantidad).toLocaleString("es-CO")}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
};

export default Pedidos;
