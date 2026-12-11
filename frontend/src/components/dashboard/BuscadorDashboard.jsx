const BuscadorDashboard = ({ valor, onChange, etiqueta, placeholder }) => (
  <label className="block text-sm font-semibold text-slate-200">
    {etiqueta}
    <input
      type="search"
      value={valor}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      aria-label={etiqueta}
      className="mt-2 block w-full rounded-lg border-2 border-slate-500 bg-fondo px-4 py-3 text-base text-white placeholder:text-slate-300 focus:border-acento focus:outline-none focus:ring-2 focus:ring-acento/30"
    />
  </label>
);

export default BuscadorDashboard;
