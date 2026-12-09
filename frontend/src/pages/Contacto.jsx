import { useState } from "react";
import { MdEmail, MdPhone, MdLocationOn, MdAccessTime } from "react-icons/md";
import InputField from "../components/InputField";
import TextAreaField from "../components/TextAreaField";
import Button from "../components/Button";
import { apiRequest } from "../services/api";

const Contacto = () => {
  // Un useState por cada dato del formulario
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [telefono, setTelefono] = useState("");
  const [asunto, setAsunto] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  const manejarEnvio = async (e) => {
    e.preventDefault();
    setError("");
    setEnviado(false);
    setEnviando(true);
    try {
      await apiRequest("/contacto", {
        method: "POST",
        body: JSON.stringify({ nombre, correo, telefono, asunto, mensaje }),
      });
      setEnviado(true);
      setNombre("");
      setCorreo("");
      setTelefono("");
      setAsunto("");
      setMensaje("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-12">
      <div className="mb-8 text-center">
        <h1 className="text-5xl text-white">Contáctanos</h1>
        <p className="mt-2 text-slate-400">
          ¿Dudas sobre tallas, pedidos o envíos? Escríbenos y te ayudamos a elegir tu prenda.
        </p>
      </div>

      {/* Formulario a la izquierda, información a la derecha (apilados en celular) */}
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Formulario de contacto */}
        <form
          onSubmit={manejarEnvio}
          className="space-y-4 rounded-xl border border-borde bg-tarjeta p-6 lg:col-span-3"
        >
          <h2 className="text-xl font-semibold text-white">Envíanos un mensaje</h2>

          <InputField
            id="nombre"
            label="Nombre completo"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Tu nombre"
            minLength={2}
            maxLength={60}
          />
          <InputField
            id="correo"
            label="Correo electrónico"
            type="email"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            placeholder="tucorreo@ejemplo.com"
            maxLength={100}
          />
          <InputField
            id="telefono"
            label="Teléfono"
            type="tel"
            value={telefono}
            onChange={(e) => setTelefono(e.target.value)}
            placeholder="+57 300 000 0000"
            minLength={7}
            maxLength={30}
          />
          <InputField
            id="asunto"
            label="Asunto"
            value={asunto}
            onChange={(e) => setAsunto(e.target.value)}
            placeholder="¿En qué te podemos ayudar?"
            minLength={3}
            maxLength={120}
          />
          <TextAreaField
            id="mensaje"
            label="Mensaje"
            value={mensaje}
            onChange={(e) => setMensaje(e.target.value)}
            placeholder="Cuéntanos qué buzo o chaqueta estás buscando..."
            minLength={5}
            maxLength={5000}
          />

          <Button type="submit" disabled={enviando}>
            {enviando ? "Enviando..." : "Enviar mensaje"}
          </Button>

          {error && <p role="alert" className="text-center text-sm text-red-400">{error}</p>}

          {enviado && (
            <p className="text-center text-sm text-green-400">
              ¡Gracias! Recibimos tu mensaje y te responderemos pronto.
            </p>
          )}
        </form>

        {/* Información de contacto */}
        <div className="space-y-4 rounded-xl border border-borde bg-tarjeta p-6 lg:col-span-2">
          <h2 className="text-xl font-semibold text-white">Información de contacto</h2>
          <p className="flex items-start gap-3">
            <MdEmail className="mt-1 shrink-0 text-xl text-acento" />
            <span>
              <strong className="text-acento">Correo electrónico:</strong>
              <br />
              hola@crownwear.co
            </span>
          </p>
          <p className="flex items-start gap-3">
            <MdPhone className="mt-1 shrink-0 text-xl text-acento" />
            <span>
              <strong className="text-acento">Teléfono:</strong>
              <br />
              +57 300 000 0000
            </span>
          </p>
          <p className="flex items-start gap-3">
            <MdLocationOn className="mt-1 shrink-0 text-xl text-acento" />
            <span>
              <strong className="text-acento">Dirección:</strong>
              <br />
              Medellín, Colombia
            </span>
          </p>
          <p className="flex items-start gap-3">
            <MdAccessTime className="mt-1 shrink-0 text-xl text-acento" />
            <span>
              <strong className="text-acento">Horario de atención:</strong>
              <br />
              Lunes a sábado, de 9:00 a. m. a 7:00 p. m.
            </span>
          </p>
        </div>
      </div>

      {/* Mapa (antes estaba en el footer) */}
      <section className="mt-6 rounded-xl border border-borde bg-tarjeta p-6">
        <h2 className="mb-4 text-xl font-semibold text-white">Ubicación</h2>
        <iframe
          title="Ubicación de CrownWear en Google Maps"
          src="https://www.google.com/maps?q=Medell%C3%ADn,+Colombia&output=embed"
          className="h-72 w-full rounded-lg border-0 sm:h-96"
          loading="lazy"
        ></iframe>
      </section>
    </main>
  );
};

export default Contacto;
