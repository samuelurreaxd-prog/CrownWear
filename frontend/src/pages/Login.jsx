import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthCard from "../components/AuthCard";
import InputField from "../components/InputField";
import Button from "../components/Button";
import { rutaInicial, useAuth } from "../context/auth";

const Login = () => {
  const [correoGuardado] = useState(() => localStorage.getItem("correoRecordado"));
  const [correo, setCorreo] = useState(correoGuardado || "");
  const [contrasena, setContrasena] = useState("");
  const [recordarme, setRecordarme] = useState(Boolean(correoGuardado));
  const [mensaje, setMensaje] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [intentoEnvio, setIntentoEnvio] = useState(false);
  const navigate = useNavigate();
  const { iniciarSesion } = useAuth();

  const correoFaltante = !correo.trim();
  const contrasenaFaltante = !contrasena;
  const mensajeCampo = (campo) => {
    if (!intentoEnvio) return "";
    if (correoFaltante && contrasenaFaltante) {
      return "Faltan el correo y la contraseña.";
    }
    if (campo === "correo" && correoFaltante) return "Falta el correo.";
    if (campo === "contrasena" && contrasenaFaltante) {
      return "Falta la contraseña.";
    }
    return "";
  };

  const manejarEnvio = async (e) => {
    e.preventDefault();
    setMensaje("");
    setIntentoEnvio(true);
    if (correoFaltante || contrasenaFaltante) return;
    setEnviando(true);

    try {
      const usuario = await iniciarSesion({ correo, password: contrasena });
      if (recordarme) {
        localStorage.setItem("correoRecordado", correo);
      } else {
        localStorage.removeItem("correoRecordado");
      }
      navigate(rutaInicial(usuario), { replace: true });
    } catch (error) {
      setMensaje(error.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <AuthCard titulo="Iniciar sesión" subtitulo="Ingresa para ver tus pedidos y tus favoritos">
      <form noValidate onSubmit={manejarEnvio} className="space-y-4">
        <InputField
          id="correo"
          label="Correo electrónico"
          type="email"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          placeholder="tucorreo@ejemplo.com"
          autoComplete="email"
          error={mensajeCampo("correo")}
        />
        <InputField
          id="contrasena"
          label="Contraseña"
          type="password"
          mostrarToggleContrasena
          value={contrasena}
          onChange={(e) => setContrasena(e.target.value)}
          placeholder="••••••••"
          minLength={6}
          autoComplete="current-password"
          error={mensajeCampo("contrasena")}
        />

        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2 text-slate-300">
            <input
              type="checkbox"
              checked={recordarme}
              onChange={(e) => setRecordarme(e.target.checked)}
              className="accent-orange-500"
            />
            Recordarme
          </label>
          <Link to="/recuperar" className="text-acento hover:underline">
            ¿Olvidaste tu contraseña?
          </Link>
        </div>

        <Button type="submit" disabled={enviando}>
          {enviando ? "Ingresando..." : "Iniciar sesión"}
        </Button>

        {mensaje && <p role="alert" className="text-center text-sm text-red-400">{mensaje}</p>}
      </form>

      <p className="mt-6 text-center text-sm text-slate-400">
        ¿No tienes cuenta?{" "}
        <Link to="/registro" className="font-semibold text-acento hover:underline">
          Crear una cuenta
        </Link>
      </p>
    </AuthCard>
  );
};

export default Login;
