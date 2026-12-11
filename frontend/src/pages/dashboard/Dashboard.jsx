import { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { useAuth } from "../../context/auth";
import BuscadorDashboard from "../../components/dashboard/BuscadorDashboard";
import { coincideTextoBusqueda } from "../../utils/busqueda";

const Dashboard = () => {
  const [busqueda, setBusqueda] = useState("");
  const { usuario } = useAuth();
  const { permisos, cargandoPermisos, errorPermisos } = useOutletContext();
  const tienePermiso = (permiso) =>
    usuario.rol === "Administrador" || permisos.includes(permiso);
  const secciones = [
    ...(tienePermiso("productos")
      ? [
          {
            titulo: "Productos",
            descripcion: "Crea, edita y administra el catálogo.",
            to: "/dashboard/productos",
          },
        ]
      : []),
    ...(tienePermiso("servicios")
      ? [
          {
            titulo: "Servicios",
            descripcion: "Administra el catálogo de servicios.",
            to: "/dashboard/servicios",
          },
          {
            titulo: "Solicitudes de servicio",
            descripcion: "Lee y responde solicitudes de clientes.",
            to: "/dashboard/solicitudes-servicio",
          },
        ]
      : []),
    ...(tienePermiso("ventas")
      ? [
          {
            titulo: "Pedidos",
            descripcion: "Consulta compras y actualiza su estado.",
            to: "/dashboard/pedidos",
          },
          {
            titulo: "Transacciones",
            descripcion: "Revisa estados y referencias de pagos simulados.",
            to: "/dashboard/transacciones",
          },
          {
            titulo: "Gráficas",
            descripcion: "Compara ventas mensuales y unidades por categoría.",
            to: "/dashboard/graficas",
          },
        ]
      : []),
    ...(tienePermiso("mensajes")
      ? [
          {
            titulo: "Mensajes",
            descripcion: "Consulta y administra los mensajes de contacto.",
            to: "/dashboard/mensajes",
          },
        ]
      : []),
    ...(usuario.rol === "Administrador"
      ? [
          {
            titulo: "Usuarios",
            descripcion: "Crea, edita y elimina cuentas de clientes y empleados.",
            to: "/dashboard/usuarios",
          },
        ]
      : []),
  ];
  const seccionesFiltradas = secciones.filter((seccion) =>
    coincideTextoBusqueda(busqueda, [seccion.titulo, seccion.descripcion]),
  );

  return (
    <section>
      <h2 className="mb-5 text-3xl text-white">Panel de control</h2>
      <div className="mb-5 rounded-xl border border-slate-600 bg-tarjeta p-4">
        <BuscadorDashboard
          valor={busqueda}
          onChange={setBusqueda}
          etiqueta="Buscar módulos"
          placeholder="Nombre o descripción del módulo"
        />
        <p aria-live="polite" className="mt-2 text-sm text-slate-300">
          Mostrando {seccionesFiltradas.length} de {secciones.length} módulos
        </p>
      </div>
      {cargandoPermisos && (
        <p className="mb-4 text-slate-300">Cargando accesos...</p>
      )}
      {errorPermisos && (
        <p role="alert" className="mb-4 text-red-400">{errorPermisos}</p>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {seccionesFiltradas.map((seccion) => (
          <Link
            key={seccion.to}
            to={seccion.to}
            className="rounded-xl border border-borde bg-tarjeta p-6 transition hover:border-acento"
          >
            <h3 className="text-2xl font-bold text-white">{seccion.titulo}</h3>
            <p className="mt-2 text-slate-400">{seccion.descripcion}</p>
            <span className="mt-5 inline-block font-semibold text-acento">
              Abrir sección →
            </span>
          </Link>
        ))}
      </div>
      {!cargandoPermisos && !errorPermisos && secciones.length === 0 && (
        <p className="text-slate-400">
          Aún no tienes módulos asignados. Solicita permisos al administrador.
        </p>
      )}
      {!cargandoPermisos && !errorPermisos && secciones.length > 0 && seccionesFiltradas.length === 0 && (
        <p className="text-slate-400">No hay módulos que coincidan con la búsqueda.</p>
      )}
    </section>
  );
};

export default Dashboard;
