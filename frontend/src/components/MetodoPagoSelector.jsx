import { METODOS_PAGO } from "../data/metodosPago";

const MetodoPagoSelector = ({
  metodoSeleccionado,
  onChange,
  disabled = false,
}) => (
  <fieldset className="mt-6 sm:col-span-2">
    <legend className="text-lg font-semibold text-white">
      Selecciona un método de pago
    </legend>
    <p className="mb-3 mt-1 text-sm text-slate-400">
      Elige cómo quieres simular el pago de este pedido.
    </p>
    <div className="grid gap-3 sm:grid-cols-2">
      {METODOS_PAGO.map((metodo) => {
        const seleccionado = metodoSeleccionado === metodo.id;
        return (
          <label
            key={metodo.id}
            className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition focus-within:ring-2 focus-within:ring-acento/50 ${
              seleccionado
                ? "border-acento bg-acento/10"
                : "border-borde bg-fondo hover:border-slate-500"
            } ${disabled ? "cursor-wait opacity-60" : ""}`}
          >
            <input
              type="radio"
              name="metodoPago"
              value={metodo.id}
              checked={seleccionado}
              onChange={() => onChange(metodo.id)}
              disabled={disabled}
              className="mt-1 h-4 w-4 shrink-0 accent-acento"
            />
            <span
              aria-hidden="true"
              className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg text-sm font-bold ${
                seleccionado
                  ? "bg-acento text-fondo"
                  : "bg-tarjeta text-slate-200"
              }`}
            >
              {metodo.distintivo}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-white">{metodo.id}</span>
                <span className="rounded-full border border-amber-500/30 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-200">
                  Simulado
                </span>
              </span>
              <span className="mt-1 block text-xs text-slate-400">
                {metodo.tipo}
              </span>
              <span className="mt-2 block text-sm text-slate-300">
                {metodo.descripcion}
              </span>
            </span>
          </label>
        );
      })}
    </div>
  </fieldset>
);

export default MetodoPagoSelector;
