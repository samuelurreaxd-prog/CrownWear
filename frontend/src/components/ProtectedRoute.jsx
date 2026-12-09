import { Navigate, Outlet, useLocation } from "react-router-dom";
import { rutaInicial, useAuth } from "../context/auth";

const ProtectedRoute = ({ roles }) => {
  const { usuario } = useAuth();
  const location = useLocation();

  if (!usuario) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (!roles.includes(usuario.rol)) {
    return <Navigate to={rutaInicial(usuario)} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
