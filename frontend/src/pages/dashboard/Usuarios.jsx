import { useEffect, useState } from "react";
import { useAuth } from "../../context/auth";
import { apiRequest } from "../../services/api";
import ConfirmacionEliminacion from "../../components/dashboard/ConfirmacionEliminacion";
import DashboardAlert from "../../components/dashboard/DashboardAlert";
import UsuarioDetalleModal from "../../components/dashboard/UsuarioDetalleModal";
import UsuarioFormModal from "../../components/dashboard/UsuarioFormModal";
import PermisosEmpleadoModal from "../../components/dashboard/PermisosEmpleadoModal";
import BuscadorDashboard from "../../components/dashboard/BuscadorDashboard";
import useFormValidation from "../../hooks/useFormValidation";
import { obtenerReglasContrasena } from "../../utils/passwordRules";
import { coincideTextoBusqueda } from "../../utils/busqueda";

const formularioVacio = {
  nombre: "",
  apellido: "",
  tipo_documento: "",
  numero_documento: "",
  correo: "",
  password: "",
  password_confirmacion: "",
  rol: "Empleado",
};

const Usuarios = () => {
  const { usuario } = useAuth();
  const [usuarios, setUsuarios] = useState([]);
  const [formulario, setFormulario] = useState(formularioVacio);
  const [usuarioEditado, setUsuarioEditado] = useState(null);
  const [usuarioSeleccionado, setUsuarioSeleccionado] = useState(null);
  const [empleadoPermisos, setEmpleadoPermisos] = useState(null);
  const [permisosSeleccionados, setPermisosSeleccionados] = useState([]);
  const [guardandoPermisos, setGuardandoPermisos] = useState(false);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [personaPorEliminar, setPersonaPorEliminar] = useState(null);
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [mostrarConfirmacion, setMostrarConfirmacion] = useState(false);
  const {
    erroresCampos,
    validarFormulario,
    actualizarErrorCampo,
    limpiarErrores,
  } = useFormValidation();
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const usuariosFiltrados = usuarios.filter((persona) =>
    coincideTextoBusqueda(busqueda, [
      persona.id,
      persona.nombre,
      persona.apellido,
      persona.correo,
      persona.rol,
      persona.estado,
      persona.tipo_documento,
      persona.numero_documento,
    ]),
  );

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/usuarios", { user: usuario, signal: controller.signal })
      .then(setUsuarios)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setError(requestError.message);
      })
      .finally(() => setCargando(false));
    return () => controller.abort();
  }, [usuario]);

  const actualizarCampo = (event) => {
    const campo = event.target;
    const { name, value } = campo;
    setFormulario((actual) => ({ ...actual, [name]: value }));
    const dependencias =
      name === "password"
        ? ["password_confirmacion"]
        : name === "password_confirmacion"
          ? ["password"]
          : ["nombre", "apellido"].includes(name)
            ? ["password", "password_confirmacion"]
            : [];
    actualizarErrorCampo(campo, dependencias);
  };

  const limpiarFormulario = () => {
    setFormulario(formularioVacio);
    setUsuarioEditado(null);
    setModalAbierto(false);
    setMostrarPassword(false);
    setMostrarConfirmacion(false);
    limpiarErrores();
    setError("");
  };

  const editarUsuario = (persona) => {
    setUsuarioEditado(persona);
    setMostrarPassword(false);
    setMostrarConfirmacion(false);
    limpiarErrores();
    setFormulario({
      nombre: persona.nombre,
      apellido: persona.apellido,
      correo: persona.correo,
      password: "",
      password_confirmacion: "",
      rol: persona.rol,
    });
    setModalAbierto(true);
    setError("");
    setMensaje("");
  };

  const guardarUsuario = async (event) => {
    event.preventDefault();
    setError("");
    setMensaje("");
    const formularioValido = validarFormulario(event.currentTarget, (errores) => {
      const erroresAdicionales = {};
      if (!usuarioEditado && formulario.password && !errores.password) {
        const reglas = obtenerReglasContrasena({
          password: formulario.password,
          confirmacion: formulario.password_confirmacion,
          nombre: formulario.nombre,
          apellido: formulario.apellido,
        });
        if (reglas.slice(0, -1).some((regla) => !regla.cumple)) {
          erroresAdicionales.password =
            "La contraseña no cumple todos los requisitos.";
        }
        if (
          formulario.password_confirmacion &&
          !errores.password_confirmacion &&
          !reglas[reglas.length - 1].cumple
        ) {
          erroresAdicionales.password_confirmacion =
            "Las contraseñas no coinciden.";
        }
      }
      return erroresAdicionales;
    });
    if (!formularioValido) {
      return;
    }
    setGuardando(true);
    try {
      if (usuarioEditado) {
        const datos = {
          nombre: formulario.nombre,
          apellido: formulario.apellido,
          correo: formulario.correo,
            rol: formulario.rol,
        };
        if (formulario.password) datos.password = formulario.password;
        const actualizado = await apiRequest(
          `/usuarios/${usuarioEditado.rol}/${usuarioEditado.id}`,
          {
            method: "PUT",
            user: usuario,
            body: JSON.stringify(datos),
          },
        );
        setUsuarios((actuales) =>
          actuales.map((item) =>
            item.rol === usuarioEditado.rol && item.id === usuarioEditado.id
              ? actualizado
              : item,
          ),
        );
        setMensaje(
          usuarioEditado.rol !== actualizado.rol
            ? "Rol actualizado. El usuario deberá iniciar sesión nuevamente."
            : "Usuario actualizado.",
        );
      } else {
        const creado = await apiRequest("/usuarios/personal", {
          method: "POST",
          user: usuario,
          body: JSON.stringify(formulario),
        });
        setMensaje("Cuenta de personal creada.");
        if (["Empleado", "Administrador"].includes(creado.rol)) {
          setUsuarios((actuales) => [...actuales, creado]);
        }
      }
      limpiarFormulario();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setGuardando(false);
    }
  };

  const cambiarEstado = async (persona) => {
    setError("");
    setMensaje("");
    const estado = persona.estado === "Activo" ? "Inactivo" : "Activo";
    try {
      const actualizado = await apiRequest(
        `/usuarios/${persona.rol}/${persona.id}/estado`,
        {
          method: "PATCH",
          user: usuario,
          body: JSON.stringify({ estado }),
        },
      );
      setUsuarios((actuales) =>
        actuales.map((item) =>
          item.rol === actualizado.rol && item.id === actualizado.id
            ? actualizado
            : item,
        ),
      );
      setMensaje(`Cuenta ${estado.toLowerCase()}.`);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const abrirPermisos = (empleado) => {
    setEmpleadoPermisos(empleado);
    setPermisosSeleccionados(empleado.permisos ?? []);
    setError("");
    setMensaje("");
  };

  const cambiarPermiso = (permiso) => {
    setPermisosSeleccionados((actuales) =>
      actuales.includes(permiso)
        ? actuales.filter((item) => item !== permiso)
        : [...actuales, permiso],
    );
  };

  const guardarPermisos = async (event) => {
    event.preventDefault();
    if (!empleadoPermisos) return;
    setError("");
    setMensaje("");
    setGuardandoPermisos(true);
    try {
      const actualizado = await apiRequest(
        `/empleados/${empleadoPermisos.id}/permisos`,
        {
          method: "PUT",
          user: usuario,
          body: JSON.stringify({ permisos: permisosSeleccionados }),
        },
      );
      setUsuarios((actuales) =>
        actuales.map((item) =>
          item.rol === "Empleado" && item.id === actualizado.id
            ? actualizado
            : item,
        ),
      );
      setEmpleadoPermisos(null);
      setMensaje("Permisos del empleado actualizados.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setGuardandoPermisos(false);
    }
  };

  const eliminarUsuario = async () => {
    const persona = personaPorEliminar;
    if (!persona) return;
    setPersonaPorEliminar(null);
    setError("");
    setMensaje("");
    try {
      await apiRequest(`/usuarios/${persona.rol}/${persona.id}`, {
        method: "DELETE",
        user: usuario,
      });
      setUsuarios((actuales) =>
        actuales.filter(
          (item) => item.rol !== persona.rol || item.id !== persona.id,
        ),
      );
      if (usuarioEditado?.rol === persona.rol && usuarioEditado.id === persona.id) {
        limpiarFormulario();
      }
      setMensaje("Usuario eliminado.");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-3xl text-white">Usuarios</h2>
        <button
          type="button"
          onClick={() => {
            limpiarFormulario();
            setError("");
            setMensaje("");
            setModalAbierto(true);
          }}
          className="rounded-lg bg-acento px-4 py-2 font-bold text-fondo hover:bg-acento-claro"
        >
          + Crear cuenta de personal
        </button>
      </div>
      <div className="mb-5 rounded-xl border border-slate-600 bg-tarjeta p-4">
        <BuscadorDashboard
          valor={busqueda}
          onChange={setBusqueda}
          etiqueta="Buscar usuarios"
          placeholder="Nombre, correo, documento, rol o estado"
        />
        <p aria-live="polite" className="mt-2 text-sm text-slate-300">
          Mostrando {usuariosFiltrados.length} de {usuarios.length} usuarios
        </p>
      </div>
      {!modalAbierto && error && (
        <DashboardAlert mensaje={error} className="mb-4" />
      )}
      {mensaje && (
        <DashboardAlert tipo="success" mensaje={mensaje} className="mb-4" />
      )}

      <UsuarioFormModal
        open={modalAbierto}
        onClose={limpiarFormulario}
        usuarioEditado={usuarioEditado}
        formulario={formulario}
        onChange={actualizarCampo}
        onSubmit={guardarUsuario}
        guardando={guardando}
        error={error}
        erroresCampos={erroresCampos}
        mostrarPassword={mostrarPassword}
        setMostrarPassword={setMostrarPassword}
        mostrarConfirmacion={mostrarConfirmacion}
        setMostrarConfirmacion={setMostrarConfirmacion}
      />

      <ConfirmacionEliminacion
        open={Boolean(personaPorEliminar)}
        onClose={() => setPersonaPorEliminar(null)}
        onConfirm={eliminarUsuario}
        elemento={
          personaPorEliminar
            ? `la cuenta de ${personaPorEliminar.nombre} ${personaPorEliminar.apellido}`
            : ""
        }
      />

      <UsuarioDetalleModal
        usuario={usuarioSeleccionado}
        onClose={() => setUsuarioSeleccionado(null)}
      />
      <PermisosEmpleadoModal
        empleado={empleadoPermisos}
        permisos={permisosSeleccionados}
        onChange={cambiarPermiso}
        onClose={() => setEmpleadoPermisos(null)}
        onSubmit={guardarPermisos}
        guardando={guardandoPermisos}
      />

      {cargando && <p className="text-slate-300">Cargando usuarios...</p>}
      {!cargando && usuarios.length > 0 && usuariosFiltrados.length === 0 && (
        <p className="mb-5 text-slate-400">
          No hay usuarios que coincidan con la búsqueda.
        </p>
      )}
      {["Cliente", "Empleado", "Administrador"].map((rol) => {
        const personas = usuariosFiltrados.filter((persona) => persona.rol === rol);
        if (busqueda.trim() && personas.length === 0) return null;
        const titulos = {
          Cliente: "Clientes",
          Empleado: "Empleados",
          Administrador: "Administradores",
        };
        const titulo = titulos[rol];
        return (
          <section key={rol} className="mb-8">
            <h3 className="mb-4 text-xl font-bold text-white">{titulo}</h3>
            {!cargando && personas.length === 0 && !error && (
              <p className="text-slate-400">No hay {titulo.toLowerCase()} registrados.</p>
            )}
            {["Activo", "Inactivo"].map((estado) => {
              const usuariosEstado = personas.filter(
                (persona) => persona.estado === estado,
              );
              const activo = estado === "Activo";
              return (
                <div key={estado} className="mb-6">
                  <h4
                    className={`mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wide ${
                      activo ? "text-green-300" : "text-red-300"
                    }`}
                  >
                    {estado}s
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs ${
                        activo
                          ? "bg-green-500/15 text-green-300"
                          : "bg-red-500/15 text-red-300"
                      }`}
                    >
                      {usuariosEstado.length}
                    </span>
                  </h4>
                  {usuariosEstado.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-borde px-4 py-3 text-sm text-slate-500">
                      No hay usuarios {estado.toLowerCase()}s.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {usuariosEstado.map((persona) => (
                        <article
                          key={`${persona.rol}-${persona.id}`}
                          className="flex flex-col justify-between gap-3 rounded-xl border border-borde bg-tarjeta p-4 sm:flex-row sm:items-center"
                        >
                          <div>
                            <div className="mb-1 flex flex-wrap items-center gap-2">
                              <h4 className="font-semibold text-white">
                                {persona.nombre} {persona.apellido}
                              </h4>
                              <span
                                className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${
                                  activo
                                    ? "border-green-500/30 bg-green-500/10 text-green-300"
                                    : "border-red-500/30 bg-red-500/10 text-red-300"
                                }`}
                              >
                                {estado}
                              </span>
                            </div>
                            {persona.numero_documento && (
                              <p className="text-xs text-slate-400">
                                {persona.tipo_documento}: {persona.numero_documento}
                              </p>
                            )}
                            <p className="text-sm text-slate-400">{persona.correo}</p>
                            <p className="text-xs text-slate-500">{persona.rol}</p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => setUsuarioSeleccionado(persona)}
                              className="rounded-lg border border-borde px-3 py-2 text-sm text-slate-200 hover:border-acento"
                            >
                              Ver
                            </button>
                            <button
                              type="button"
                              onClick={() => editarUsuario(persona)}
                              className="rounded-lg border border-borde px-3 py-2 text-sm text-slate-200 hover:border-acento"
                            >
                              Editar
                            </button>
                            {persona.rol === "Empleado" && (
                              <button
                                type="button"
                                onClick={() => abrirPermisos(persona)}
                                className="rounded-lg border border-acento px-3 py-2 text-sm text-acento hover:bg-acento/10"
                              >
                                Permisos
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => cambiarEstado(persona)}
                              className={`rounded-lg border px-3 py-2 text-sm ${
                                activo
                                  ? "border-red-900 text-red-300 hover:bg-red-950"
                                  : "border-green-900 text-green-300 hover:bg-green-950"
                              }`}
                            >
                              {activo ? "Desactivar cuenta" : "Activar cuenta"}
                            </button>
                            {persona.rol !== "Administrador" && (
                              <button
                                type="button"
                                onClick={() => setPersonaPorEliminar(persona)}
                                className="rounded-lg border border-red-900 px-3 py-2 text-sm text-red-300 hover:bg-red-950"
                              >
                                Eliminar
                              </button>
                            )}
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        );
      })}
    </section>
  );
};

export default Usuarios;
