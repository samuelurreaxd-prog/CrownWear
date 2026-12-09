import { useEffect, useState } from "react";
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
const images = [
{ id: 1, image: imagen1, title: "Hoodies Oversize",
description: "Un corte relajado y cómodo para darle un toque urbano a tu día." },
{ id: 2, image: imagen2, title: "Buzos Clásicos",
description: "Suavidad y abrigo para acompañarte en los días más frescos." },
{ id: 3, image: imagen3, title: "Chaquetas Bomber",
description: "Un básico versátil que combina con todos tus outfits." },
{ id: 4, image: imagen4, title: "Chaquetas de Cuero",
description: "Diseños con carácter para destacar en cualquier ocasión." },
{ id: 5, image: imagen5, title: "Chaquetas Rompevientos",
description: "Ligeras y prácticas para protegerte cuando cambia el clima." },
{ id: 6, image: imagen6, title: "Buzos con Cremallera",
description: "Una opción cómoda y fácil de combinar para todos los días." },
{ id: 7, image: imagen7, title: "Chaquetas Denim",
description: "El estilo atemporal de la mezclilla, listo para cualquier plan." },
{ id: 8, image: imagen8, title: "Buzos Deportivos",
description: "Comodidad y libertad de movimiento para tu rutina diaria." },
{ id: 9, image: imagen9, title: "Chaquetas para el Frío",
description: "Abrigo y estilo para disfrutar los días de bajas temperaturas." },
{ id: 10, image: imagen10, title: "Nuevos Favoritos",
description: "Descubre buzos y chaquetas para renovar tu estilo." }
];
const Carousel = () => {
const [currentIndex, setCurrentIndex] = useState(0);
const currentImage = images[currentIndex];
const previousImage = () => {
setCurrentIndex((previous) =>
previous === 0 ? images.length - 1 : previous - 1
);
};
const nextImage = () => {
setCurrentIndex((previous) =>
(previous + 1) % images.length
);
};
useEffect(() => {
const interval = setInterval(() => {
setCurrentIndex((previous) =>
(previous + 1) % images.length
);
}, 5000);

return () => clearInterval(interval);
}, []);
return (
<section className="container my-5">
<div className="text-center mb-4">
<h2 className="fw-bold">Encuentra tu estilo en CrownWear</h2>
<p className="text-secondary">
Buzos y chaquetas para acompañarte en cada temporada.
</p>
</div>
<div className="carousel-container">
<img src={currentImage.image}
alt={currentImage.title} className="carousel-image" />
<div className="carousel-caption-custom">
<h3>{currentImage.title}</h3>
<p>{currentImage.description}</p>
<span>Imagen {currentIndex + 1} de {images.length}</span>
</div>
<button className="carousel-control previous"
onClick={previousImage} aria-label="Imagen anterior">
&#10094;
</button>
<button className="carousel-control next"
onClick={nextImage} aria-label="Imagen siguiente">
&#10095;
</button>
</div>
<div className="carousel-indicators-custom">
{images.map((image, index) => (
<button key={image.id}
className={`indicator ${currentIndex === index ? "active" : ""}`}
 onClick={() => setCurrentIndex(index)}
aria-label={`Mostrar imagen ${index + 1}`}

aria-current={currentIndex === index ? "true" : undefined}
/>
))}
</div>
</section>
);
};
export default Carousel;