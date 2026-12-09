import { Link } from "react-router-dom";
import icono from "../assets/images/icono.png";

// Logotipo de la aplicación. Se usa en el Header y en el Footer.
const Logo = () => {
  return (
    <Link to="/" className="flex items-center gap-2 font-titulo text-2xl uppercase tracking-wider text-white">
      {/* Icono de CrownWear como símbolo del logo */}
      <img src={icono} alt="Icono de CrownWear" className="h-10 w-10 rounded-full" />
      Crown<span className="text-acento">Wear</span>
    </Link>
  );
};

export default Logo;
