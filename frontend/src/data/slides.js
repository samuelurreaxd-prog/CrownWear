// Datos del carrusel: las 10 imágenes con su título y descripción.
// Para usar tus fotos reales, reemplaza los archivos imagen1... imagen10 en src/assets/images
// (con el mismo nombre y extensión) o cambia las rutas de los imports.
import imagen1 from "../assets/images/imagen1.jpg";
import imagen2 from "../assets/images/imagen2.jpg";
import imagen3 from "../assets/images/imagen3.jpg";
import imagen4 from "../assets/images/imagen4.jpg";
import imagen5 from "../assets/images/imagen5.jpg";
import imagen6 from "../assets/images/imagen6.webp";
import imagen7 from "../assets/images/imagen7.webp";
import imagen8 from "../assets/images/imagen8.jpg";
import imagen9 from "../assets/images/imagen9.webp";
import imagen10 from "../assets/images/imagen10.jpg";

const slides = [
  { id: 1, image: imagen1, title: "Hoodies Oversize",
    description: "Comodidad total con el corte urbano que está marcando tendencia." },
  { id: 2, image: imagen2, title: "Buzos Clásicos",
    description: "Algodón suave y felpa interior para los días fríos." },
  { id: 3, image: imagen3, title: "Chaquetas Bomber",
    description: "Un básico de calle que combina con todo tu outfit." },
  { id: 4, image: imagen4, title: "Chaquetas de Cuero",
    description: "Carácter y estilo que nunca pasan de moda." },
  { id: 5, image: imagen5, title: "Rompevientos",
    description: "Ligeras, resistentes y listas para el clima impredecible." },
  { id: 6, image: imagen6, title: "Buzos con Cremallera",
    description: "Versátiles para abrir, cerrar y combinar en cualquier ocasión." },
  { id: 7, image: imagen7, title: "Chaquetas Denim",
    description: "El clásico de mezclilla con un aire renovado." },
  { id: 8, image: imagen8, title: "Buzos Deportivos",
    description: "Telas que respiran para entrenar y para el día a día." },
  { id: 9, image: imagen9, title: "Colección Invierno",
    description: "Abrigos y puffers para mantener el calor sin perder el estilo." },
  { id: 10, image: imagen10, title: "Edición Limitada",
    description: "Diseños exclusivos en pocas unidades. ¡Corre por el tuyo!" },
];

export default slides;
