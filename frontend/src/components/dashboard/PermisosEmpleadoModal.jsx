const modulos = [
  {
    codigo: "productos",
    nombre: "Productos",
    detalle: "Crear, editar, desactivar y eliminar productos.",
  },
  {
    codigo: "servicios",
    nombre: "Servicios y solicitudes",
    detalle: "Gestionar el catálogo y responder solicitudes de servicio.",
  },
  {
    codigo: "ventas",
    nombre: "Ventas y transacciones",
    detalle: "Consultar pedidos, actualizar su estado y revisar pagos.",
  },
  {
    codigo: "mensajes",
    nombre: "Mensajes",
    detalle: "Consultar y eliminar mensajes de contacto.",
  },
];

const PermisosEmpleadoModal = ({
  empleado,
  permisos,
  onChange,
  onClose,
  onSubmit,
  guardando,
}) => {
  if (!empleado) return null;

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-[70] grid place-items-center bg-black/70 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !guardando) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="permisos-empleado-titulo"
        className="w-full max-w-xl rounded-xl border border-borde bg-tarjeta p-6 shadow-2xl"
      >
        <h2
          id="permisos-empleado-titulo"
          className="text-2xl font-bold text-white"
        >
          Permisos de {empleado.nombre} {empleado.apellido}
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          El empleado solo verá y podrá gestionar los módulos seleccionados.
        </p>
        <form onSubmit={onSubmit} className="mt-5 space-y-3">
          {modulos.map((modulo) => (
            <label
              key={modulo.codigo}
              className="flex cursor-pointer gap-3 rounded-lg border border-borde bg-fondo p-4"
            >
              <input
                type="checkbox"
                checked={permisos.includes(modulo.codigo)}
                onChange={() => onChange(modulo.codigo)}
                className="mt-1 h-4 w-4 accent-orange-500"
              />
              <span>
                <span className="block font-semibold text-white">
                  {modulo.nombre}
                </span>
                <span className="mt-1 block text-sm text-slate-400">
                  {modulo.detalle}
                </span>
              </span>
            </label>
          ))}
          <div className="flex flex-wrap justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              disabled={guardando}
              className="rounded-lg border border-borde px-4 py-2 font-semibold text-slate-200"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="rounded-lg bg-acento px-4 py-2 font-bold text-fondo disabled:opacity-50"
            >
              {guardando ? "Guardando..." : "Guardar permisos"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};

export default PermisosEmpleadoModal;
