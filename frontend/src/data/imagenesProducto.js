import mercado1 from "../assets/images/mercado1.jpg";
import mercado2 from "../assets/images/mercado2.jpg";
import mercado3 from "../assets/images/mercado3.webp";

export const imagenesLocalesProducto = [
  { value: "local:mercado1", label: "Mercado 1", src: mercado1 },
  { value: "local:mercado2", label: "Mercado 2", src: mercado2 },
  { value: "local:mercado3", label: "Mercado 3", src: mercado3 },
];

export function resolverImagenProducto(imagen) {
  return imagenesLocalesProducto.find((item) => item.value === imagen)?.src ?? imagen;
}
