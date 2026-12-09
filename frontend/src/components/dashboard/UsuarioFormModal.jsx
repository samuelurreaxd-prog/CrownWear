import Modal from "./Modal";
import DashboardAlert from "./DashboardAlert";
import FormFieldError from "../FormFieldError";
import PasswordRequirements from "../PasswordRequirements";
import { MdVisibility, MdVisibilityOff } from "react-icons/md";
import { TIPOS_DOCUMENTO } from "../../utils/documentos";

const UsuarioFormModal = ({
  open,
  onClose,
  usuarioEditado,
  formulario,
  onChange,
  onSubmit,
  guardando,
  error,
  erroresCampos,
  mostrarPassword,
  setMostrarPassword,
  mostrarConfirmacion,
  setMostrarConfirmacion,
}) => (
  <Modal
    open={open}
    onClose={onClose}
    title={usuarioEditado ? "Editar usuario" : "Crear cuenta de personal"}
  >
    <form noValidate onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
      {error && <DashboardAlert mensaje={error} className="sm:col-span-2" />}
      <label className="text-sm text-slate-300">
        Nombre
        <input
          id="nombre"
          name="nombre"
          value={formulario.nombre}
          onChange={onChange}
          minLength={2}
          maxLength={60}
          required
          aria-invalid={Boolean(erroresCampos.nombre)}
          aria-describedby={erroresCampos.nombre ? "nombre-error" : undefined}
          className={`mt-1 w-full rounded-lg border bg-fondo px-3 py-2 text-white ${
            erroresCampos.nombre ? "border-red-500" : "border-borde"
          }`}
        />
        <FormFieldError id="nombre-error" mensaje={erroresCampos.nombre} />
      </label>
      <label className="text-sm text-slate-300">
        Apellido
        <input
          id="apellido"
          name="apellido"
          value={formulario.apellido}
          onChange={onChange}
          minLength={2}
          maxLength={60}
          required
          aria-invalid={Boolean(erroresCampos.apellido)}
          aria-describedby={erroresCampos.apellido ? "apellido-error" : undefined}
          className={`mt-1 w-full rounded-lg border bg-fondo px-3 py-2 text-white ${
            erroresCampos.apellido ? "border-red-500" : "border-borde"
          }`}
        />
        <FormFieldError id="apellido-error" mensaje={erroresCampos.apellido} />
      </label>
      <label className="text-sm text-slate-300">
        Correo electrónico
        <input
          id="correo"
          name="correo"
          type="email"
          value={formulario.correo}
          onChange={onChange}
          maxLength={100}
          autoComplete="email"
          required
          aria-invalid={Boolean(erroresCampos.correo)}
          aria-describedby={erroresCampos.correo ? "correo-error" : undefined}
          className={`mt-1 w-full rounded-lg border bg-fondo px-3 py-2 text-white ${
            erroresCampos.correo ? "border-red-500" : "border-borde"
          }`}
        />
        <FormFieldError id="correo-error" mensaje={erroresCampos.correo} />
      </label>
      {!usuarioEditado && (
        <>
          <label className="text-sm text-slate-300">
            Tipo de documento
            <select
              id="tipo_documento"
              name="tipo_documento"
              value={formulario.tipo_documento}
              onChange={onChange}
              required
              aria-invalid={Boolean(erroresCampos.tipo_documento)}
              aria-describedby={
                erroresCampos.tipo_documento ? "tipo_documento-error" : undefined
              }
              className={`mt-1 w-full rounded-lg border bg-fondo px-3 py-2 text-white ${
                erroresCampos.tipo_documento ? "border-red-500" : "border-borde"
              }`}
            >
              <option value="" disabled>Selecciona un tipo de documento</option>
              {TIPOS_DOCUMENTO.map((tipo) => (
                <option key={tipo} value={tipo}>{tipo}</option>
              ))}
            </select>
            <FormFieldError
              id="tipo_documento-error"
              mensaje={erroresCampos.tipo_documento}
            />
          </label>
          <label className="text-sm text-slate-300">
            Número de documento
            <input
              id="numero_documento"
              name="numero_documento"
              value={formulario.numero_documento}
              onChange={onChange}
              minLength={5}
              maxLength={30}
              autoComplete="off"
              required
              aria-invalid={Boolean(erroresCampos.numero_documento)}
              aria-describedby={
                erroresCampos.numero_documento
                  ? "numero_documento-error"
                  : undefined
              }
              className={`mt-1 w-full rounded-lg border bg-fondo px-3 py-2 text-white ${
                erroresCampos.numero_documento ? "border-red-500" : "border-borde"
              }`}
            />
            <FormFieldError
              id="numero_documento-error"
              mensaje={erroresCampos.numero_documento}
            />
          </label>
        </>
      )}
      {usuarioEditado ? (
        <label className="text-sm text-slate-300">
          Rol
          <select
            name="rol"
            value={formulario.rol}
            onChange={onChange}
            className="mt-1 w-full rounded-lg border border-borde bg-fondo px-3 py-2 text-white"
          >
            <option value="Cliente">Cliente</option>
            <option value="Empleado">Empleado</option>
            <option value="Administrador">Administrador</option>
          </select>
        </label>
      ) : (
        <label className="text-sm text-slate-300">
          Rol
          <select
            name="rol"
            value={formulario.rol}
            onChange={onChange}
            className="mt-1 w-full rounded-lg border border-borde bg-fondo px-3 py-2 text-white"
          >
            <option value="Empleado">Empleado</option>
            <option value="Administrador">Administrador</option>
          </select>
        </label>
      )}
      <label className="text-sm text-slate-300 sm:col-span-2">
        {usuarioEditado ? "Nueva contraseña (opcional)" : "Contraseña"}
        <div className="relative mt-1">
          <input
            id="password"
            name="password"
            type={mostrarPassword ? "text" : "password"}
            value={formulario.password}
            onChange={onChange}
            minLength={10}
            maxLength={usuarioEditado ? 45 : 40}
            autoComplete="new-password"
            required={!usuarioEditado}
            placeholder={usuarioEditado ? "Dejar vacío para conservarla" : ""}
            aria-invalid={Boolean(erroresCampos.password)}
            aria-describedby={erroresCampos.password ? "password-error" : undefined}
            className={`w-full rounded-lg border bg-fondo px-3 py-2 pr-10 text-white ${
              erroresCampos.password ? "border-red-500" : "border-borde"
            }`}
          />
          <button
            type="button"
            onClick={() => setMostrarPassword((visible) => !visible)}
            aria-label={mostrarPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
            aria-pressed={mostrarPassword}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 transition hover:text-white focus-visible:outline-2 focus-visible:outline-acento"
          >
            {mostrarPassword ? <MdVisibilityOff aria-hidden="true" /> : <MdVisibility aria-hidden="true" />}
          </button>
        </div>
        <FormFieldError id="password-error" mensaje={erroresCampos.password} />
      </label>
      {!usuarioEditado && (
        <>
          <label className="text-sm text-slate-300 sm:col-span-2">
            Confirmar contraseña
            <div className="relative mt-1">
              <input
                id="password_confirmacion"
                name="password_confirmacion"
                type={mostrarConfirmacion ? "text" : "password"}
                value={formulario.password_confirmacion}
                onChange={onChange}
                minLength={10}
                maxLength={40}
                autoComplete="new-password"
                required
                aria-invalid={Boolean(erroresCampos.password_confirmacion)}
                aria-describedby={
                  erroresCampos.password_confirmacion
                    ? "password_confirmacion-error"
                    : undefined
                }
                className={`w-full rounded-lg border bg-fondo px-3 py-2 pr-10 text-white ${
                  erroresCampos.password_confirmacion
                    ? "border-red-500"
                    : "border-borde"
                }`}
              />
              <button
                type="button"
                onClick={() => setMostrarConfirmacion((visible) => !visible)}
                aria-label={
                  mostrarConfirmacion
                    ? "Ocultar confirmación de contraseña"
                    : "Mostrar confirmación de contraseña"
                }
                aria-pressed={mostrarConfirmacion}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 transition hover:text-white focus-visible:outline-2 focus-visible:outline-acento"
              >
                {mostrarConfirmacion ? <MdVisibilityOff aria-hidden="true" /> : <MdVisibility aria-hidden="true" />}
              </button>
            </div>
            <FormFieldError
              id="password_confirmacion-error"
              mensaje={erroresCampos.password_confirmacion}
            />
          </label>
          <div className="sm:col-span-2">
            <PasswordRequirements
              password={formulario.password}
              confirmacion={formulario.password_confirmacion}
              nombre={formulario.nombre}
              apellido={formulario.apellido}
            />
          </div>
        </>
      )}
      <button
        type="submit"
        disabled={guardando}
        className="rounded-lg bg-acento px-4 py-2 font-bold text-fondo disabled:opacity-60 sm:col-span-2 sm:justify-self-start"
      >
        {guardando
          ? "Guardando..."
          : usuarioEditado
            ? "Guardar cambios"
            : "Crear cuenta"}
      </button>
      {usuarioEditado && (
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-borde px-4 py-2 text-slate-200 sm:col-span-2 sm:justify-self-start"
        >
          Cancelar edición
        </button>
      )}
    </form>
  </Modal>
);

export default UsuarioFormModal;
