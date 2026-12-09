import { useEffect, useId, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { MdShoppingCart } from "react-icons/md";
import Logo from "./Logo";
import { useAuth } from "../context/auth";
import { useCart } from "../context/useCart";

const enlacesPublicos = [
  { to: "/", texto: "Inicio" },
  { to: "/nosotros", texto: "Nuestra marca" },
  { to: "/contacto", texto: "Contacto" },
];

const claseEnlace = ({ isActive }) =>
  isActive
    ? "text-acento font-semibold"
    : "text-slate-300 hover:text-white";

const Header = () => {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [perfilAbierto, setPerfilAbierto] = useState(false);
  const perfilRef = useRef(null);
  const perfilMenuId = useId();
  const { usuario, cerrarSesion } = useAuth();
  const { carrito } = useCart();
  const navigate = useNavigate();
  const cantidadEnCarrito = carrito.reduce(
    (total, item) => total + item.cantidad,
    0,
  );
  const enlaces = [
    ...enlacesPublicos,
    ...(usuario
      ? [
          { to: "/mercado", texto: "Mercado" },
          { to: "/servicios", texto: "Servicios" },
        ]
      : []),
  ];

  const salir = () => {
    cerrarSesion();
    setMenuAbierto(false);
    setPerfilAbierto(false);
    navigate("/");
  };

  useEffect(() => {
    if (!perfilAbierto) return undefined;

    const cerrarAlHacerClickFuera = (event) => {
      if (!perfilRef.current?.contains(event.target)) setPerfilAbierto(false);
    };
    const cerrarConEscape = (event) => {
      if (event.key === "Escape") setPerfilAbierto(false);
    };

    document.addEventListener("mousedown", cerrarAlHacerClickFuera);
    document.addEventListener("keydown", cerrarConEscape);
    return () => {
      document.removeEventListener("mousedown", cerrarAlHacerClickFuera);
      document.removeEventListener("keydown", cerrarConEscape);
    };
  }, [perfilAbierto]);

  const iniciales = `${usuario?.nombre?.trim().charAt(0) || ""}${
    usuario?.apellido?.trim().charAt(0) || ""
  }`.toUpperCase() || "P";

  return (
    <header className="fixed top-0 left-0 z-50 w-full border-b-2 border-b-acento bg-fondo">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Logo />

        <div className="flex items-center gap-4">
          <ul className="hidden items-center gap-6 md:flex">
            {enlaces.map((enlace) => (
              <li key={enlace.to}>
                <NavLink to={enlace.to} end className={claseEnlace}>
                  {enlace.texto}
                </NavLink>
              </li>
            ))}
            {!usuario && (
              <li>
                <NavLink
                  to="/login"
                  className="rounded-lg bg-acento px-4 py-2 font-bold text-fondo shadow-lg shadow-acento/25 transition hover:bg-acento-claro"
                >
                  Iniciar sesión
                </NavLink>
              </li>
            )}
          </ul>

          {usuario?.rol === "Cliente" && (
            <Link
              to="/carrito"
              aria-label={
                cantidadEnCarrito
                  ? `Carrito, ${cantidadEnCarrito} productos`
                  : "Carrito"
              }
              title="Carrito"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg border border-borde text-slate-200 transition hover:border-acento hover:text-acento sm:w-auto sm:gap-2 sm:px-3"
            >
              <MdShoppingCart aria-hidden="true" className="text-xl" />
              <span className="hidden text-sm font-semibold sm:inline">
                Carrito
              </span>
              {cantidadEnCarrito > 0 && (
                <span className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-acento px-1 text-xs font-bold text-fondo">
                  {cantidadEnCarrito}
                </span>
              )}
            </Link>
          )}

          {usuario && (
            <div ref={perfilRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setPerfilAbierto((abierto) => !abierto);
                  setMenuAbierto(false);
                }}
                aria-label={`Abrir perfil de ${usuario.nombre}`}
                aria-haspopup="true"
                aria-expanded={perfilAbierto}
                aria-controls={perfilMenuId}
                className="grid h-10 w-10 place-items-center rounded-full border border-acento bg-tarjeta font-bold text-acento transition hover:bg-acento hover:text-fondo"
              >
                {iniciales}
              </button>
              {perfilAbierto && (
                <div
                  id={perfilMenuId}
                  className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-xl border border-borde bg-tarjeta shadow-xl"
                >
                  <div className="border-b border-borde px-4 py-3">
                    <p className="font-semibold text-white">
                      {usuario.nombre} {usuario.apellido}
                    </p>
                    <p className="truncate text-sm text-slate-400">{usuario.correo}</p>
                    <p className="mt-1 text-xs text-acento">{usuario.rol}</p>
                  </div>
                  {usuario.rol !== "Cliente" && (
                    <Link
                      to="/dashboard"
                      onClick={() => setPerfilAbierto(false)}
                      className="block border-b border-borde px-4 py-3 text-sm text-slate-200 hover:bg-fondo hover:text-white"
                    >
                      Dashboard
                    </Link>
                  )}
                  {usuario.rol === "Cliente" && (
                    <Link
                      to="/mis-pedidos"
                      onClick={() => setPerfilAbierto(false)}
                      className="block border-b border-borde px-4 py-3 text-sm text-slate-200 hover:bg-fondo hover:text-white"
                    >
                      Mis pedidos
                    </Link>
                  )}
                  <Link
                    to="/perfil"
                    onClick={() => setPerfilAbierto(false)}
                    className="block px-4 py-3 text-sm text-slate-200 hover:bg-fondo hover:text-white"
                  >
                    Editar perfil
                  </Link>
                  <button
                    type="button"
                    onClick={salir}
                    className="block w-full border-t border-borde px-4 py-3 text-left text-sm text-red-300 hover:bg-fondo"
                  >
                    Cerrar sesión
                  </button>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            className="text-3xl text-white md:hidden"
            onClick={() => setMenuAbierto((abierto) => !abierto)}
            aria-label={menuAbierto ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={menuAbierto}
          >
            {menuAbierto ? "✕" : "☰"}
          </button>
        </div>
      </nav>

      {menuAbierto && (
        <ul className="flex flex-col gap-4 border-t border-borde bg-fondo px-4 py-4 md:hidden">
          {enlaces.map((enlace) => (
            <li key={enlace.to}>
              <NavLink
                to={enlace.to}
                end
                className={claseEnlace}
                onClick={() => setMenuAbierto(false)}
              >
                {enlace.texto}
              </NavLink>
            </li>
          ))}
          {!usuario && (
            <li>
              <NavLink
                to="/login"
                className="font-semibold text-acento"
                onClick={() => setMenuAbierto(false)}
              >
                Iniciar sesión
              </NavLink>
            </li>
          )}
        </ul>
      )}
    </header>
  );
};

export default Header;
