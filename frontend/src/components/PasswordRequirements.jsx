import { obtenerReglasContrasena } from "../utils/passwordRules";

const PasswordRequirements = (datos) => (
  <div
    aria-label="Requisitos de la contraseña"
    aria-live="polite"
    className="rounded-lg border border-borde bg-fondo p-3 text-sm"
  >
    <p className="mb-2 font-medium text-slate-200">
      La contraseña debe cumplir:
    </p>
    <ul className="space-y-1">
      {obtenerReglasContrasena(datos).map((regla) => (
        <li
          key={regla.texto}
          className={regla.cumple ? "text-green-400" : "text-slate-400"}
        >
          <span aria-hidden="true">{regla.cumple ? "✓" : "○"}</span>{" "}
          {regla.texto}
        </li>
      ))}
    </ul>
  </div>
);

export default PasswordRequirements;
