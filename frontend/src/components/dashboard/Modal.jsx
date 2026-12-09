import { useEffect, useId, useRef } from "react";

const Modal = ({ open, onClose, title, children }) => {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-xl border border-borde bg-tarjeta p-0 text-white shadow-2xl backdrop:bg-black/70"
    >
      <div className="flex items-center justify-between border-b border-borde px-5 py-4">
        <h2 id={titleId} className="text-2xl">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar ventana"
          className="rounded-lg border border-borde px-3 py-1 text-slate-300 hover:border-acento hover:text-white"
        >
          ✕
        </button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
};

export default Modal;
