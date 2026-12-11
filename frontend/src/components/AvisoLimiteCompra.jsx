import Modal from "./dashboard/Modal";

const AvisoLimiteCompra = ({ open, onClose }) => (
  <Modal open={open} onClose={onClose} title="Límite de compra alcanzado">
    <div className="rounded-lg border border-acento/30 bg-acento/10 p-4">
      <p className="font-semibold text-white">
        Puedes comprar hasta 99 productos en total por pedido.
      </p>
      <p className="mt-2 text-sm text-slate-300">
        Para agregar más productos, realiza otro pedido.
      </p>
    </div>
    <div className="mt-6 flex justify-end">
      <button
        type="button"
        onClick={onClose}
        className="rounded-lg bg-acento px-5 py-2 font-bold text-fondo transition hover:bg-acento-claro"
      >
        Entendido
      </button>
    </div>
  </Modal>
);

export default AvisoLimiteCompra;
