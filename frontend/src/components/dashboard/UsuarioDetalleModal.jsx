import Modal from "./Modal";

const UsuarioDetalleModal = ({ usuario, onClose }) => (
  <Modal
    open={Boolean(usuario)}
    onClose={onClose}
    title="Información del usuario"
  >
    {usuario && (
      <>
        <div className="mb-5 rounded-xl border border-borde bg-fondo/60 p-4">
          <h3 className="text-xl font-semibold text-white">
            {usuario.nombre} {usuario.apellido}
          </h3>
          <p className="mt-1 text-sm text-slate-400">{usuario.correo}</p>
        </div>
        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              ID de usuario
            </dt>
            <dd className="mt-1 text-slate-200">{usuario.id}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Rol
            </dt>
            <dd className="mt-1 text-slate-200">{usuario.rol}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Estado
            </dt>
            <dd
              className={`mt-1 font-semibold ${
                usuario.estado === "Activo" ? "text-green-300" : "text-red-300"
              }`}
            >
              {usuario.estado}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Tipo de documento
            </dt>
            <dd className="mt-1 text-slate-200">
              {usuario.tipo_documento || "No registrado"}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Número de documento
            </dt>
            <dd className="mt-1 text-slate-200">
              {usuario.numero_documento || "No registrado"}
            </dd>
          </div>
        </dl>
        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-borde px-4 py-2 text-slate-200 hover:border-acento"
          >
            Cerrar
          </button>
        </div>
      </>
    )}
  </Modal>
);

export default UsuarioDetalleModal;
