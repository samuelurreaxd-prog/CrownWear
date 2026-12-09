import { Link, useOutletContext } from "react-router-dom";
import { useAuth } from "../../context/auth";

const RequierePermiso = ({ permiso, children }) => {
  const { usuario } = useAuth();
  const { permisos, cargandoPermisos, errorPermisos } = useOutletContext();

  if (cargandoPermisos) {
    return <p className="text-slate-300">Verificando permisos...</p>;
  }
  if (errorPermisos) {
    return (
      <p role="alert" className="text-red-400">
        {errorPermisos}
      </p>
    );
  }
  if (
    usuario.rol !== "Administrador" &&
    !permisos.includes(permiso)
  ) {
    return (
      <section className="rounded-xl border border-borde bg-tarjeta p-6">
        <h2 className="text-2xl font-bold text-white">Acceso no habilitado</h2>
        <p className="mt-2 text-slate-400">
          Solicita al administrador que te asigne permisos para esta sección.
        </p>
        <Link
          to="/dashboard"
          className="mt-4 inline-block font-semibold text-acento hover:underline"
        >
          Volver al resumen
        </Link>
      </section>
    );
  }
  return children;
};

export default RequierePermiso;
