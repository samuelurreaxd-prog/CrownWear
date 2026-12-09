const Nosotros = () => {
  return (
    <main className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="mb-4 text-5xl text-white">Nuestra marca</h1>
      <p className="text-lg text-slate-300">
        Somos una tienda de buzos y chaquetas pensada para quienes buscan
        comodidad, calidad y un estilo propio.
      </p>
      <p className="mt-3 text-slate-400">
        Seleccionamos telas suaves, cortes modernos y acabados duraderos para que
        cada prenda se sienta tan bien como se ve, ya sea para la calle, el trabajo o el fin de semana.
      </p>

      {/* Dos tarjetas: una columna en celular, dos en pantallas medianas */}
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-borde bg-tarjeta p-6">
          <h2 className="mb-2 text-xl font-semibold text-acento">Misión</h2>
          <p className="text-slate-400">
            Vestir a nuestros clientes con buzos y chaquetas de calidad, a precios
            justos y con una atención cercana en cada compra.
          </p>
        </div>
        <div className="rounded-xl border border-borde bg-tarjeta p-6">
          <h2 className="mb-2 text-xl font-semibold text-acento">Visión</h2>
          <p className="text-slate-400">
            Ser la tienda de referencia en ropa urbana de abrigo, reconocida por su
            estilo, su calidad y la confianza de su comunidad.
          </p>
        </div>
      </div>
    </main>
  );
};

export default Nosotros;
