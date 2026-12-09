import { useState } from "react";
import { useAuth } from "../context/auth";
import { apiRequest } from "../services/api";

const Perfil = () => {
  const { usuario, actualizarUsuario } = useAuth();
  const [formulario, setFormulario] = useState({
    nombre: usuario.nombre,
    apellido: usuario.apellido,
    correo: usuario.correo,
    password_actual: "",
    password_nueva: "",
  });
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  const actualizarCampo = (event) => {
    setFormulario((actual) => ({
      ...actual,
      [event.target.name]: event.target.value,
    }));
  };

  const guardarPerfil = async (event) => {
    event.preventDefault();
    setError("");
    setMensaje("");

    const cambiaPassword = formulario.password_actual || formulario.password_nueva;
    if (cambiaPassword && (!formulario.password_actual || !formulario.password_nueva)) {
      setError("Para cambiar la contraseña, completa la actual y la nueva.");
      return;
    }

    const datos = {
      nombre: formulario.nombre,
      apellido: formulario.apellido,
      correo: formulario.correo,
    };
    if (cambiaPassword) {
      datos.password_actual = formulario.password_actual;
      datos.password_nueva = formulario.password_nueva;
    }

    setGuardando(true);
    try {
      const actualizado = await apiRequest("/perfil", {
        method: "PUT",
        user: usuario,
        body: JSON.stringify(datos),
      });
      actualizarUsuario(actualizado);
      setFormulario({
        nombre: actualizado.nombre,
        apellido: actualizado.apellido,
        correo: actualizado.correo,
        password_actual: "",
        password_nueva: "",
      });
      setMensaje("Perfil actualizado correctamente.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-2 text-4xl text-white">Editar perfil</h1>
      <p className="mb-8 text-slate-400">
        Actualiza tus datos personales y, si lo deseas, cambia tu contraseña.
      </p>
      {error && <p role="alert" className="mb-4 text-red-400">{error}</p>}
      {mensaje && <p role="status" className="mb-4 text-green-400">{mensaje}</p>}

      <form
        onSubmit={guardarPerfil}
        className="grid gap-5 rounded-xl border border-borde bg-tarjeta p-6 sm:grid-cols-2"
      >
        <label className="text-sm text-slate-300">
          Nombre
          <input
            name="nombre"
            value={formulario.nombre}
            onChange={actualizarCampo}
            minLength={2}
            maxLength={60}
            required
            className="mt-1 w-full rounded-lg border border-borde bg-fondo px-3 py-2 text-white"
          />
        </label>
        <label className="text-sm text-slate-300">
          Apellido
          <input
            name="apellido"
            value={formulario.apellido}
            onChange={actualizarCampo}
            minLength={2}
            maxLength={60}
            required
            className="mt-1 w-full rounded-lg border border-borde bg-fondo px-3 py-2 text-white"
          />
        </label>
        <label className="text-sm text-slate-300 sm:col-span-2">
          Correo electrónico
          <input
            name="correo"
            type="email"
            value={formulario.correo}
            onChange={actualizarCampo}
            maxLength={100}
            autoComplete="email"
            required
            className="mt-1 w-full rounded-lg border border-borde bg-fondo px-3 py-2 text-white"
          />
        </label>
        <div className="border-t border-borde pt-5 sm:col-span-2">
          <h2 className="text-xl text-white">Cambiar contraseña</h2>
          <p className="mt-1 text-sm text-slate-400">
            Deja estos campos vacíos si no deseas cambiarla. La nueva contraseña debe tener al menos 10 caracteres.
          </p>
        </div>
        <label className="text-sm text-slate-300">
          Contraseña actual
          <input
            name="password_actual"
            type="password"
            value={formulario.password_actual}
            onChange={actualizarCampo}
            maxLength={45}
            autoComplete="current-password"
            className="mt-1 w-full rounded-lg border border-borde bg-fondo px-3 py-2 text-white"
          />
        </label>
        <label className="text-sm text-slate-300">
          Nueva contraseña
          <input
            name="password_nueva"
            type="password"
            value={formulario.password_nueva}
            onChange={actualizarCampo}
            minLength={10}
            maxLength={45}
            autoComplete="new-password"
            className="mt-1 w-full rounded-lg border border-borde bg-fondo px-3 py-2 text-white"
          />
        </label>
        <button
          type="submit"
          disabled={guardando}
          className="rounded-lg bg-acento px-4 py-2 font-bold text-fondo transition hover:bg-acento-claro disabled:opacity-60 sm:col-span-2 sm:justify-self-start"
        >
          {guardando ? "Guardando..." : "Guardar cambios"}
        </button>
      </form>
    </main>
  );
};

export default Perfil;
