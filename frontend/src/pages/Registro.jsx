import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthCard from "../components/AuthCard";
import InputField from "../components/InputField";
import Button from "../components/Button";
import PasswordRequirements from "../components/PasswordRequirements";
import { contrasenaValida } from "../utils/passwordRules";
import { rutaInicial, useAuth } from "../context/auth";
import { apiRequest } from "../services/api";
import { TIPOS_DOCUMENTO } from "../utils/documentos";

const correoValido = (valor) =>
  valor.length <= 100 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor);

const Registro = () => {
  const [nombre, setNombre] = useState("");
  const [apellido, setApellido] = useState("");
  const [tipoDocumento, setTipoDocumento] = useState("");
  const [numeroDocumento, setNumeroDocumento] = useState("");
  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [hayError, setHayError] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [intentoEnvio, setIntentoEnvio] = useState(false);
  const { iniciarSesion } = useAuth();
  const navigate = useNavigate();

  const nombreValido = nombre.length >= 2 && nombre.length <= 60;
  const apellidoValido = apellido.length >= 2 && apellido.length <= 60;
  const tipoDocumentoValido = TIPOS_DOCUMENTO.includes(tipoDocumento);
  const numeroDocumentoValido =
    numeroDocumento.trim().length >= 5 && numeroDocumento.trim().length <= 30;
  const emailValido = correoValido(correo);
  const reglasContrasena = {
    password: contrasena,
    confirmacion: confirmar,
    nombre,
    apellido,
  };
  const cumplePoliticaContrasena = contrasenaValida({
    ...reglasContrasena,
    confirmacion: contrasena,
  });
  const confirmarValido =
    confirmar.length >= 10 && confirmar.length <= 20 && confirmar === contrasena;

  const errores = {
    nombre: intentoEnvio
      ? !nombre.trim()
        ? "Falta el nombre."
        : !nombreValido
          ? "El nombre debe tener entre 2 y 60 caracteres."
          : ""
      : "",
    apellido: intentoEnvio
      ? !apellido.trim()
        ? "Falta el apellido."
        : !apellidoValido
          ? "El apellido debe tener entre 2 y 60 caracteres."
          : ""
      : "",
    tipoDocumento: intentoEnvio && !tipoDocumentoValido
      ? "Selecciona un tipo de documento."
      : "",
    numeroDocumento: intentoEnvio
      ? !numeroDocumento.trim()
        ? "Falta el número de documento."
        : !numeroDocumentoValido
          ? "El documento debe tener entre 5 y 30 caracteres."
          : ""
      : "",
    correo: intentoEnvio
      ? !correo.trim()
        ? "Falta el correo electrónico."
        : !emailValido
          ? "Ingresa un correo electrónico válido."
          : ""
      : "",
    contrasena: intentoEnvio
      ? !contrasena
        ? "Falta la contraseña."
        : !cumplePoliticaContrasena
          ? "La contraseña no cumple los requisitos."
          : ""
      : "",
    confirmar: intentoEnvio
      ? !confirmar
        ? "Falta la confirmación de contraseña."
        : !confirmarValido
          ? "Las contraseñas no coinciden o no cumplen la longitud requerida."
          : ""
      : "",
  };

  const manejarCambio = (actualizar) => (e) => {
    actualizar(e.target.value);
    setMensaje("");
    setHayError(false);
  };

  const manejarEnvio = async (e) => {
    e.preventDefault();
    setIntentoEnvio(true);

    if (
      !nombreValido ||
      !apellidoValido ||
      !tipoDocumentoValido ||
      !numeroDocumentoValido ||
      !emailValido ||
      !cumplePoliticaContrasena ||
      !confirmarValido
    ) {
      return;
    }

    setEnviando(true);
    setMensaje("");
    try {
      await apiRequest("/registro", {
        method: "POST",
        body: JSON.stringify({
          nombre,
          apellido,
          tipo_documento: tipoDocumento,
          numero_documento: numeroDocumento.trim(),
          correo,
          password: contrasena,
          password_confirmacion: confirmar,
        }),
      });
      const usuario = await iniciarSesion({ correo, password: contrasena });
      navigate(rutaInicial(usuario), { replace: true });
    } catch (error) {
      setHayError(true);
      setMensaje(error.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <AuthCard
      titulo="Crear una cuenta"
      subtitulo="Únete a CrownWear y entérate primero de cada lanzamiento"
      ancho="max-w-3xl"
      mostrarLogo
      variante="registro"
    >
      <form
        noValidate
        onSubmit={manejarEnvio}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
      >
        <InputField
          id="nombre"
          label="Nombre"
          value={nombre}
          onChange={manejarCambio(setNombre)}
          placeholder="Tu nombre"
          minLength={2}
          maxLength={60}
          autoComplete="given-name"
          requisito="Debe tener entre 2 y 60 caracteres."
          valido={nombreValido}
          error={errores.nombre}
        />
        <InputField
          id="apellido"
          label="Apellido"
          value={apellido}
          onChange={manejarCambio(setApellido)}
          placeholder="Tu apellido"
          minLength={2}
          maxLength={60}
          autoComplete="family-name"
          requisito="Debe tener entre 2 y 60 caracteres."
          valido={apellidoValido}
          error={errores.apellido}
        />
        <label className="text-sm font-medium text-slate-300">
          Tipo de documento
          <select
            id="tipoDocumento"
            value={tipoDocumento}
            onChange={manejarCambio(setTipoDocumento)}
            required
            aria-invalid={Boolean(errores.tipoDocumento)}
            aria-describedby={errores.tipoDocumento ? "tipoDocumento-error" : undefined}
            className={`mt-1 w-full rounded-lg border bg-fondo px-3 py-2 text-white focus:outline-none ${
              errores.tipoDocumento
                ? "border-red-500 focus:border-red-400"
                : "border-borde focus:border-acento"
            }`}
          >
            <option value="" disabled>Selecciona tu tipo de documento</option>
            {TIPOS_DOCUMENTO.map((tipo) => (
              <option key={tipo} value={tipo}>{tipo}</option>
            ))}
          </select>
          {errores.tipoDocumento && (
            <span id="tipoDocumento-error" role="alert" className="mt-1 block text-xs text-red-400">
              {errores.tipoDocumento}
            </span>
          )}
        </label>
        <InputField
          id="numeroDocumento"
          label="Número de documento"
          value={numeroDocumento}
          onChange={manejarCambio(setNumeroDocumento)}
          placeholder="Ingresa tu número de documento"
          minLength={5}
          maxLength={30}
          autoComplete="off"
          requisito="Debe tener entre 5 y 30 caracteres."
          valido={numeroDocumentoValido}
          error={errores.numeroDocumento}
        />
        <div className="sm:col-span-2">
          <InputField
            id="correo"
            label="Correo electrónico"
            type="email"
            value={correo}
            onChange={manejarCambio(setCorreo)}
            placeholder="tucorreo@ejemplo.com"
            maxLength={100}
            autoComplete="email"
            requisito="Ingresa un correo válido de máximo 100 caracteres."
            valido={emailValido}
            error={errores.correo}
          />
        </div>
        <div>
          <InputField
            id="contrasena"
            label="Contraseña"
            type="password"
            mostrarToggleContrasena
            value={contrasena}
            onChange={manejarCambio(setContrasena)}
            placeholder="••••••••"
            minLength={10}
            maxLength={20}
            autoComplete="new-password"
            error={errores.contrasena}
          />
          <PasswordRequirements
            password={contrasena}
            confirmacion={confirmar}
            nombre={nombre}
            apellido={apellido}
          />
        </div>
        <InputField
          id="confirmar"
          label="Confirmar contraseña"
          type="password"
          mostrarToggleContrasena
          value={confirmar}
          onChange={manejarCambio(setConfirmar)}
          placeholder="••••••••"
          minLength={10}
          maxLength={20}
          autoComplete="new-password"
          requisito="Debe tener entre 10 y 20 caracteres y coincidir con la contraseña."
          valido={confirmarValido}
          error={errores.confirmar}
        />
        <div className="space-y-4 sm:col-span-2">
          <Button type="submit" disabled={enviando}>
            {enviando ? "Creando cuenta..." : "Registrarme"}
          </Button>

          {mensaje && (
            <p
              role="alert"
              className={`text-center text-sm ${hayError ? "text-red-400" : "text-green-400"}`}
            >
              {mensaje}
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Link
              to="/"
              className="rounded-lg border border-borde px-4 py-2 text-center font-semibold text-slate-200 transition hover:border-acento hover:text-white"
            >
              Ir al inicio
            </Link>
            <Link
              to="/login"
              className="rounded-lg border border-acento px-4 py-2 text-center font-semibold text-acento transition hover:bg-acento hover:text-fondo"
            >
              Ir a iniciar sesión
            </Link>
          </div>
        </div>
      </form>
    </AuthCard>
  );
};

export default Registro;
