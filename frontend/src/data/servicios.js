import imagenEstampados from "../assets/images/servicio1.jpg";
import imagenCosido from "../assets/images/servicio2.jpg";

const imagenesServicio = {
  servicio1: imagenEstampados,
  servicio2: imagenCosido,
};

export function resolverImagenServicio(imagen) {
  return imagenesServicio[imagen] || imagen;
}
