// Botón reutilizable con el estilo de la aplicación.
const Button = ({ children, type = "button", onClick, disabled = false }) => {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className="w-full rounded-lg bg-acento px-4 py-2 font-bold uppercase tracking-wide text-fondo shadow-lg shadow-acento/25 transition hover:bg-acento-claro disabled:cursor-not-allowed disabled:opacity-60"
    >
      {children}
    </button>
  );
};

export default Button;
