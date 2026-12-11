import { Routes, Route, useLocation } from "react-router-dom";
import Header from "./components/Header";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";
import RequierePermiso from "./components/dashboard/RequierePermiso";
import WhatsAppButton from "./components/WhatsAppButton";
import AssistantChat from "./components/AssistantChat";
import { AuthProvider } from "./context/AuthContext";
import CartProvider from "./context/CartProvider";
import Index from "./pages/Index";
import Nosotros from "./pages/Nosotros";
import Contacto from "./pages/Contacto";
import Login from "./pages/Login";
import Registro from "./pages/Registro";
import Recuperar from "./pages/Recuperar";
import Mercado from "./pages/Mercado";
import DetalleProducto from "./pages/DetalleProducto";
import Servicios from "./pages/Servicios";
import DetalleServicio from "./pages/DetalleServicio";
import PagoSimulado from "./pages/PagoSimulado";
import MisPedidos from "./pages/MisPedidos";
import Dashboard from "./pages/dashboard/Dashboard";
import DashboardLayout from "./pages/dashboard/DashboardLayout";
import Productos from "./pages/dashboard/Productos";
import Pedidos from "./pages/dashboard/Pedidos";
import Usuarios from "./pages/dashboard/Usuarios";
import Mensajes from "./pages/dashboard/Mensajes";
import SolicitudesServicios from "./pages/dashboard/SolicitudesServicios";
import ServiciosDashboard from "./pages/dashboard/Servicios";
import Transacciones from "./pages/dashboard/Transacciones";
import Graficas from "./pages/dashboard/Graficas";
import Perfil from "./pages/Perfil";
import Carrito from "./pages/Carrito";
import Checkout from "./pages/Checkout";

const App = () => {
  const { pathname } = useLocation();
  const enDashboard = pathname.startsWith("/dashboard");
  const enRegistro = pathname === "/registro";

  return (
    <AuthProvider>
      <CartProvider>
        {!enDashboard && !enRegistro && <Header />}

        {/* pt-16 deja espacio para que el navbar fijo no tape el contenido */}
        <div className={`min-h-screen ${enDashboard || enRegistro ? "" : "pt-16"}`}>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/nosotros" element={<Nosotros />} />
            <Route path="/contacto" element={<Contacto />} />
            <Route path="/login" element={<Login />} />
            <Route path="/registro" element={<Registro />} />
            <Route path="/recuperar" element={<Recuperar />} />
            <Route element={<ProtectedRoute roles={["Cliente", "Empleado", "Administrador"]} />}>
              <Route path="/servicios" element={<Servicios />} />
              <Route path="/servicios/:servicioId" element={<DetalleServicio />} />
            </Route>
            <Route element={<ProtectedRoute roles={["Cliente", "Empleado", "Administrador"]} />}>
              <Route path="/perfil" element={<Perfil />} />
            </Route>
            <Route element={<ProtectedRoute roles={["Cliente", "Empleado", "Administrador"]} />}>
              <Route path="/mercado" element={<Mercado />} />
              <Route path="/mercado/:productoId" element={<DetalleProducto />} />
            </Route>
            <Route element={<ProtectedRoute roles={["Cliente"]} />}>
              <Route path="/mis-pedidos" element={<MisPedidos />} />
              <Route path="/carrito" element={<Carrito />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/pago/:pedidoId" element={<PagoSimulado />} />
            </Route>
            <Route element={<ProtectedRoute roles={["Empleado", "Administrador"]} />}>
              <Route path="/dashboard" element={<DashboardLayout />}>
                <Route index element={<Dashboard />} />
                <Route
                  path="productos"
                  element={
                    <RequierePermiso permiso="productos">
                      <Productos />
                    </RequierePermiso>
                  }
                />
                <Route
                  path="servicios"
                  element={
                    <RequierePermiso permiso="servicios">
                      <ServiciosDashboard />
                    </RequierePermiso>
                  }
                />
                <Route
                  path="solicitudes-servicio"
                  element={
                    <RequierePermiso permiso="servicios">
                      <SolicitudesServicios />
                    </RequierePermiso>
                  }
                />
                <Route
                  path="pedidos"
                  element={
                    <RequierePermiso permiso="ventas">
                      <Pedidos />
                    </RequierePermiso>
                  }
                />
                <Route
                  path="transacciones"
                  element={
                    <RequierePermiso permiso="ventas">
                      <Transacciones />
                    </RequierePermiso>
                  }
                />
                <Route
                  path="graficas"
                  element={
                    <RequierePermiso permiso="ventas">
                      <Graficas />
                    </RequierePermiso>
                  }
                />
                <Route
                  path="mensajes"
                  element={
                    <RequierePermiso permiso="mensajes">
                      <Mensajes />
                    </RequierePermiso>
                  }
                />
                <Route element={<ProtectedRoute roles={["Administrador"]} />}>
                  <Route path="usuarios" element={<Usuarios />} />
                </Route>
              </Route>
            </Route>
            <Route
              path="*"
              element={
                <div className="py-20 text-center">
                  <h1 className="text-5xl font-bold text-acento">404</h1>
                  <p className="mt-2 text-slate-400">La ruta que buscas no existe.</p>
                </div>
              }
            />
          </Routes>
        </div>

        {!enDashboard && !enRegistro && <Footer />}
        {!enDashboard && <WhatsAppButton />}
        <AssistantChat />
      </CartProvider>
    </AuthProvider>
  );
};

export default App;
