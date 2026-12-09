import Modal from "./Modal";

const ConfirmacionEliminacion = ({
  open,
  onClose,
  onConfirm,
  elemento,
}) => (
  <Modal open={open} onClose={onClose} title="Confirmar eliminación">
    <p className="text-slate-200">
      ¿Estás seguro de que deseas eliminar <strong>{elemento}</strong>?
    </p>
    <p className="mt-2 text-sm text-slate-400">
      Esta acción no se puede deshacer.
    </p>
    <div className="mt-6 flex justify-end gap-3">
      <button
        type="button"
        onClick={onClose}
        className="rounded-lg border border-borde px-4 py-2 text-slate-200 transition hover:border-slate-400"
      >
        Cancelar
      </button>
      <button
        type="button"
        onClick={onConfirm}
        className="rounded-lg bg-red-700 px-4 py-2 font-semibold text-white transition hover:bg-red-600"
      >
        Sí, eliminar
      </button>
    </div>
  </Modal>
);

export default ConfirmacionEliminacion;
