// Tarjeta centrada que usan Login, Registro y Recuperar contraseña.
import Logo from "./Logo";

const AuthCard = ({
  titulo,
  subtitulo,
  children,
  ancho = "max-w-md",
  mostrarLogo = false,
  variante = "",
}) => {
  return (
    <main
      className={`flex justify-center px-4 py-12 ${
        variante === "registro" ? "registro-auth-main" : ""
      }`}
    >
      <div
        className={`w-full ${ancho} rounded-xl p-6 shadow-2xl sm:p-8 ${
          variante === "registro"
            ? "registro-auth-card"
            : "border border-borde bg-tarjeta shadow-acento/10"
        }`}
      >
        {mostrarLogo && (
          <div className="mb-6">
            <Logo />
          </div>
        )}
        <h1 className="text-4xl text-white">{titulo}</h1>
        <p className="mb-6 mt-1 text-sm text-slate-400">{subtitulo}</p>
        {children}
      </div>
    </main>
  );
};

export default AuthCard;
