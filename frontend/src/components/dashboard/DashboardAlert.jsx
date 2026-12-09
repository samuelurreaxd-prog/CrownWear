const estilos = {
  error: {
    role: "alert",
    icono: "!",
    clases: "border-red-500/30 bg-red-950/40 text-red-200",
  },
  success: {
    role: "status",
    icono: "✓",
    clases: "border-emerald-500/30 bg-emerald-950/40 text-emerald-200",
  },
  warning: {
    role: "status",
    icono: "!",
    clases: "border-amber-500/30 bg-amber-950/40 text-amber-200",
  },
};

const DashboardAlert = ({ mensaje, tipo = "error", className = "" }) => {
  const estilo = estilos[tipo];

  return (
    <div
      role={estilo.role}
      className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${estilo.clases} ${className}`}
    >
      <span
        aria-hidden="true"
        className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-current text-xs font-bold"
      >
        {estilo.icono}
      </span>
      <p>{mensaje}</p>
    </div>
  );
};

export default DashboardAlert;
