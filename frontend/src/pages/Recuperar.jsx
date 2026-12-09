import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import AuthCard from "../components/AuthCard";
import InputField from "../components/InputField";
import Button from "../components/Button";
import { apiRequest } from "../services/api";

const Recuperar = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [restablecida, setRestablecida] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [errorPassword, setErrorPassword] = useState("");
  const [errorConfirmacion, setErrorConfirmacion] = useState("");

  const manejarSolicitud = async (e) => {
    e.preventDefault();
    setError("");
    setEnviando(true);
    try {
      await apiRequest("/recuperar-password", {
        method: "POST",
        body: JSON.stringify({ correo }),
      });
      setEnviado(true);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setEnviando(false);
    }
  };

  const manejarRestablecimiento = async (e) => {
    e.preventDefault();
    setError("");
    setErrorPassword("");
    setErrorConfirmacion("");
    if (password.length < 10 || password.length > 20) {
      setErrorPassword("La contraseña debe tener entre 10 y 20 caracteres.");
      return;
    }
    if (password !== confirmacion) {
      setErrorConfirmacion("Las contraseñas no coinciden.");
      return;
    }

    setEnviando(true);
    try {
      await apiRequest("/restablecer-password", {
        method: "POST",
        body: JSON.stringify({
          token,
          password,
          password_confirmacion: confirmacion,
        }),
      });
      setRestablecida(true);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <AuthCard
      titulo={token ? "Crear nueva contraseña" : "Recuperar contraseña"}
      subtitulo={
        token
          ? "Elige una contraseña segura para tu cuenta"
          : "Escribe tu correo y te enviaremos instrucciones"
      }
    >
      {restablecida ? (
        <div className="space-y-4 text-center">
          <p role="status" className="text-sm text-green-400">
            Tu contraseña se restableció correctamente. Ya puedes iniciar sesión.
          </p>
          <Link to="/login" className="font-semibold text-acento hover:underline">
            Ir a iniciar sesión
          </Link>
        </div>
      ) : token ? (
        <form
          noValidate
          onSubmit={manejarRestablecimiento}
          className="space-y-4"
        >
          <InputField
            id="password"
            label="Nueva contraseña"
            type="password"
            mostrarToggleContrasena
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setErrorPassword("");
            }}
            placeholder="••••••••"
            minLength={10}
            maxLength={20}
            autoComplete="new-password"
            error={errorPassword}
          />
          <p className="-mt-2 text-xs text-slate-400">
            Usa entre 10 y 20 caracteres, incluyendo mayúsculas, minúsculas,
            números y símbolos. No incluyas tu nombre ni apellido.
          </p>
          <InputField
            id="confirmacion"
            label="Confirmar contraseña"
            type="password"
            mostrarToggleContrasena
            value={confirmacion}
            onChange={(e) => {
              setConfirmacion(e.target.value);
              setErrorConfirmacion("");
            }}
            placeholder="••••••••"
            minLength={10}
            maxLength={20}
            autoComplete="new-password"
            error={errorConfirmacion}
          />
          <Button type="submit" disabled={enviando}>
            {enviando ? "Actualizando..." : "Guardar nueva contraseña"}
          </Button>
          {error && <p role="alert" className="text-center text-sm text-red-400">{error}</p>}
        </form>
      ) : (
        <form onSubmit={manejarSolicitud} className="space-y-4">
          <InputField
            id="correo"
            label="Correo electrónico"
            type="email"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            placeholder="tucorreo@ejemplo.com"
            autoComplete="email"
          />
          <Button type="submit" disabled={enviando}>
            {enviando ? "Enviando..." : "Enviar instrucciones"}
          </Button>
          {error && <p role="alert" className="text-center text-sm text-red-400">{error}</p>}
          {enviado && (
            <p role="status" className="text-center text-sm text-green-400">
              Si el correo está registrado, recibirás las instrucciones para restablecer tu contraseña.
            </p>
          )}
        </form>
      )}

      <p className="mt-6 text-center text-sm">
        <Link to="/login" className="text-acento hover:underline">
          ← Volver a iniciar sesión
        </Link>
      </p>
    </AuthCard>
  );
};

export default Recuperar;
