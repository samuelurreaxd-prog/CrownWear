import { useEffect, useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../../context/auth";
import { apiRequest } from "../../services/api";
import icono from "../../assets/images/icono.png";

const DashboardLayout = () => {
  const { usuario } = useAuth();
  const [permisos, setPermisos] = useState([]);
  const [cargandoPermisos, setCargandoPermisos] = useState(
    usuario.rol !== "Administrador",
  );
  const [errorPermisos, setErrorPermisos] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/permisos/mios", {
      user: usuario,
      signal: controller.signal,
    })
      .then(setPermisos)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          setErrorPermisos(requestError.message);
        }
      })
      .finally(() => setCargandoPermisos(false));
    return () => controller.abort();
  }, [usuario]);

  const tienePermiso = (permiso) =>
    usuario.rol === "Administrador" || permisos.includes(permiso);
  const enlaces = [
    { to: "/dashboard", texto: "Resumen", end: true },
    ...(tienePermiso("productos")
      ? [{ to: "/dashboard/productos", texto: "Productos" }]
      : []),
    ...(tienePermiso("servicios")
      ? [
          { to: "/dashboard/servicios", texto: "Servicios" },
          {
            to: "/dashboard/solicitudes-servicio",
            texto: "Solicitudes de servicio",
          },
        ]
      : []),
    ...(tienePermiso("ventas")
      ? [
          { to: "/dashboard/pedidos", texto: "Pedidos" },
          { to: "/dashboard/transacciones", texto: "Transacciones" },
          { to: "/dashboard/graficas", texto: "Gráficas" },
        ]
      : []),
    ...(tienePermiso("mensajes")
      ? [{ to: "/dashboard/mensajes", texto: "Mensajes" }]
      : []),
    ...(usuario.rol === "Administrador"
      ? [{ to: "/dashboard/usuarios", texto: "Usuarios" }]
      : []),
  ];
  const iniciales = `${usuario.nombre.trim().charAt(0)}${
    usuario.apellido.trim().charAt(0)
  }`.toUpperCase();

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 flex h-screen w-40 shrink-0 flex-col overflow-hidden border-r border-borde bg-tarjeta sm:w-56">
        <div className="border-b border-borde px-3 py-5 sm:px-5 sm:py-6">
          <Link
            to="/"
            aria-label="CrownWear"
            className="flex items-center gap-2 font-titulo text-2xl uppercase tracking-wider text-white"
          >
            <img src={icono} alt="" className="h-10 w-10 shrink-0 rounded-full" />
            <span className="hidden sm:inline">
              Crown<span className="text-acento">Wear</span>
            </span>
          </Link>
          <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-slate-500">
            Panel de {usuario.rol.toLowerCase()}
          </p>
        </div>

        <nav
          aria-label="Secciones del dashboard"
          className="dashboard-sidebar-scroll flex flex-1 flex-col overflow-y-auto p-3 sm:p-5"
        >
          <p className="mb-3 px-2 text-xs font-semibold uppercase tracking-widest text-slate-500 sm:px-3">
            Gestión
          </p>
          <ul className="flex flex-col gap-1">
            {enlaces.map((enlace) => (
              <li key={enlace.to}>
                <NavLink
                  to={enlace.to}
                  end={enlace.end}
                  className={({ isActive }) =>
                    `block rounded-r-lg border-l-2 px-2 py-3 text-sm font-semibold transition sm:px-4 ${
                      isActive
                        ? "border-acento bg-fondo text-acento"
                        : "border-transparent text-slate-300 hover:bg-fondo hover:text-white"
                    }`
                  }
                >
                  {enlace.texto}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="border-t border-borde p-3 sm:p-5">
          <div className="mb-4 flex items-center gap-2 sm:gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-acento bg-fondo text-sm font-bold text-acento sm:h-10 sm:w-10">
              {iniciales}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white sm:text-sm">
                {usuario.nombre} {usuario.apellido}
              </p>
              <p className="hidden truncate text-xs text-slate-400 sm:block">
                {usuario.correo}
              </p>
            </div>
          </div>
          <Link
            to="/"
            className="flex w-full items-center justify-center gap-1 rounded-lg bg-acento px-2 py-3 text-center text-xs font-bold text-fondo transition hover:bg-acento-claro sm:gap-2 sm:px-4 sm:text-sm"
          >
            <span aria-hidden="true">←</span>
            Volver a la página web
          </Link>
        </div>
      </aside>

      <main className="mx-auto min-w-0 w-full max-w-7xl flex-1 px-3 py-6 sm:px-6 lg:px-8 lg:py-8">
        <header className="flex flex-col gap-4 rounded-xl border border-borde bg-tarjeta p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-slate-400">
              Panel de {usuario.rol.toLowerCase()}
            </p>
            <h1 className="text-4xl text-white">Hola, {usuario.nombre}</h1>
          </div>
        </header>

        <div className="mt-6 min-w-0">
          <Outlet
            context={{
              permisos,
              cargandoPermisos,
              errorPermisos,
            }}
          />
        </div>
      </main>
    </div>
  );
};

export default DashboardLayout;
