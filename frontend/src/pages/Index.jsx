import Carousel from "../components/Carousel";
import slides from "../data/slides";

const Index = () => {
  return (
    <main>
      <section className="px-4 py-12 text-center">
        <h1 className="text-4xl text-white sm:text-6xl">
          Bienvenidos a Crown<span className="text-acento">Wear</span>
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-slate-400">
          Buzos y chaquetas con actitud urbana. Diseños que abrigan, destacan y te acompañan en cada plan.
        </p>
      </section>

      <div className="mb-8 text-center">
        <h2 className="text-3xl text-acento sm:text-4xl">
          Descubre nuestra colección
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Desde el hoodie de diario hasta la chaqueta que completa tu outfit.
        </p>
      </div>

      <Carousel slides={slides} />
    </main>
  );
};

export default Index;
