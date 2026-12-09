import { useState } from "react";
import { MdVisibility, MdVisibilityOff } from "react-icons/md";

// Campo de formulario reutilizable (etiqueta + input).
const InputField = ({
  id,
  label,
  type = "text",
  mostrarToggleContrasena = false,
  value,
  onChange,
  placeholder,
  minLength,
  maxLength,
  autoComplete,
  requisito,
  valido,
  error,
}) => {
  const [mostrarContrasena, setMostrarContrasena] = useState(false);
  const requisitoId = requisito ? `${id}-requisito` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const invalido = Boolean(error) || (valido === false && Boolean(value));
  const tipoInput =
    mostrarToggleContrasena && type === "password" && mostrarContrasena
      ? "text"
      : type;

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-300">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={tipoInput}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          minLength={minLength}
          maxLength={maxLength}
          autoComplete={autoComplete}
          required
          aria-describedby={errorId || requisitoId}
          aria-invalid={invalido}
          className={`w-full rounded-lg border bg-fondo px-3 py-2 text-white placeholder-slate-500 focus:outline-none ${
            mostrarToggleContrasena ? "pr-10" : ""
          } ${
            invalido
              ? "border-red-500 focus:border-red-400"
              : "border-borde focus:border-acento"
          }`}
        />
        {mostrarToggleContrasena && type === "password" && (
          <button
            type="button"
            onClick={() => setMostrarContrasena((visible) => !visible)}
            aria-label={mostrarContrasena ? "Ocultar contraseña" : "Mostrar contraseña"}
            aria-pressed={mostrarContrasena}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 transition hover:text-white focus-visible:outline-2 focus-visible:outline-acento"
          >
            {mostrarContrasena ? <MdVisibilityOff aria-hidden="true" /> : <MdVisibility aria-hidden="true" />}
          </button>
        )}
      </div>
      {error ? (
        <p id={errorId} role="alert" className="mt-1 text-xs text-red-400">
          {error}
        </p>
      ) : requisito ? (
        <p
          id={requisitoId}
          aria-live="polite"
          className={`mt-1 text-xs ${
            valido ? "text-green-400" : "text-slate-400"
          }`}
        >
          <span aria-hidden="true">{valido ? "✓" : "○"}</span> {requisito}
        </p>
      ) : null}
    </div>
  );
};

export default InputField;
