import { useEffect, useRef, useState } from "react";
import { MdChat, MdClose, MdDeleteOutline, MdSend } from "react-icons/md";
import { useAuth } from "../context/auth";
import { apiRequest } from "../services/api";

const AssistantChat = () => {
  const { usuario } = useAuth();
  if (!usuario || !["Cliente", "Empleado", "Administrador"].includes(usuario.rol)) {
    return null;
  }

  return (
    <AssistantChatPanel
      key={`${usuario.rol}:${usuario.id}`}
      usuario={usuario}
    />
  );
};

const AssistantChatPanel = ({ usuario }) => {
  const [abierto, setAbierto] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [mensajes, setMensajes] = useState([]);
  const [historial, setHistorial] = useState([]);
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const finalMensajesRef = useRef(null);
  const requestControllerRef = useRef(null);
  const conversacionVersionRef = useRef(0);

  useEffect(() => {
    finalMensajesRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [mensajes, enviando]);

  useEffect(() => () => requestControllerRef.current?.abort(), []);

  const reiniciarConversacion = () => {
    conversacionVersionRef.current += 1;
    requestControllerRef.current?.abort();
    requestControllerRef.current = null;
    setMensaje("");
    setMensajes([]);
    setHistorial([]);
    setError("");
    setEnviando(false);
  };

  const enviarMensaje = async (event) => {
    event.preventDefault();
    const contenido = mensaje.trim();
    if (!contenido || enviando) return;

    setMensaje("");
    setError("");
    setMensajes((actuales) => [...actuales, { role: "user", content: contenido }]);
    setEnviando(true);
    const versionConversacion = conversacionVersionRef.current;
    const controller = new AbortController();
    requestControllerRef.current = controller;

    try {
      const conversacion = [
        ...historial.slice(-18),
        { role: "user", content: contenido },
      ];
      const respuesta = await apiRequest("/chatbot", {
        method: "POST",
        user: usuario,
        signal: controller.signal,
        body: JSON.stringify({ messages: conversacion }),
      });
      if (versionConversacion !== conversacionVersionRef.current) return;
      const respuestaAsistente = { role: "assistant", content: respuesta.reply };
      setHistorial((actual) => [...actual, { role: "user", content: contenido }, respuestaAsistente].slice(-18));
      setMensajes((actuales) => [...actuales, respuestaAsistente]);
    } catch (requestError) {
      if (
        versionConversacion === conversacionVersionRef.current &&
        requestError.name !== "AbortError"
      ) {
        setError(requestError.message);
      }
    } finally {
      if (versionConversacion === conversacionVersionRef.current) {
        requestControllerRef.current = null;
        setEnviando(false);
      }
    }
  };

  return (
    <div className="fixed bottom-24 right-5 z-50 flex flex-col items-end gap-3">
      {abierto && (
        <section
          aria-label="Asistente virtual de CrownWear"
          className="flex h-[min(34rem,calc(100vh-9rem))] w-[min(24rem,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-2xl border border-borde bg-tarjeta shadow-2xl shadow-black/50"
        >
          <header className="flex items-center justify-between border-b border-borde bg-fondo/80 px-4 py-3">
            <div>
              <h2 className="font-semibold text-white">Asistente CrownWear</h2>
              <p className="text-xs text-slate-400">En línea para ayudarte</p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={reiniciarConversacion}
                disabled={!mensajes.length && !historial.length && !mensaje && !error && !enviando}
                aria-label="Reiniciar conversación"
                title="Reiniciar conversación"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-red-300 focus-visible:outline-2 focus-visible:outline-acento disabled:cursor-not-allowed disabled:opacity-40"
              >
                <MdDeleteOutline aria-hidden="true" className="text-xl" />
              </button>
              <button
                type="button"
                onClick={() => setAbierto(false)}
                aria-label="Cerrar chat"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-white focus-visible:outline-2 focus-visible:outline-acento"
              >
                <MdClose aria-hidden="true" className="text-xl" />
              </button>
            </div>
          </header>

          <div
            aria-live="polite"
            className="flex-1 space-y-3 overflow-y-auto p-4"
          >
            <div className="mr-8 rounded-xl rounded-tl-sm bg-fondo px-3 py-2 text-sm text-slate-200">
              ¡Hola, {usuario.nombre}! Soy el asistente de CrownWear. ¿En qué puedo ayudarte?
            </div>
            {mensajes.map((item, index) => (
              <div
                key={`${item.role}-${index}`}
                className={`max-w-[88%] whitespace-pre-wrap rounded-xl px-3 py-2 text-sm ${
                  item.role === "user"
                    ? "ml-auto rounded-tr-sm bg-acento text-fondo"
                    : "mr-auto rounded-tl-sm bg-fondo text-slate-200"
                }`}
              >
                {item.content}
              </div>
            ))}
            {enviando && (
              <p className="mr-auto rounded-xl bg-fondo px-3 py-2 text-sm text-slate-400">
                Escribiendo...
              </p>
            )}
            <div ref={finalMensajesRef} />
          </div>

          {error && (
            <p role="alert" className="px-4 pb-2 text-xs text-red-400">
              {error}
            </p>
          )}

          <form onSubmit={enviarMensaje} className="flex gap-2 border-t border-borde p-3">
            <textarea
              aria-label="Escribe tu mensaje"
              value={mensaje}
              onChange={(event) => setMensaje(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  event.currentTarget.form.requestSubmit();
                }
              }}
              maxLength={2000}
              rows={1}
              placeholder="Escribe tu pregunta..."
              className="max-h-24 min-h-10 flex-1 resize-y rounded-lg border border-borde bg-fondo px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-acento focus:outline-none"
            />
            <button
              type="submit"
              disabled={!mensaje.trim() || enviando}
              aria-label="Enviar mensaje"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-acento text-fondo transition hover:bg-acento-claro disabled:cursor-not-allowed disabled:opacity-50"
            >
              <MdSend aria-hidden="true" className="text-xl" />
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setAbierto((actual) => !actual)}
        aria-label={abierto ? "Cerrar asistente" : "Abrir asistente"}
        aria-expanded={abierto}
        className="flex h-14 w-14 items-center justify-center rounded-full bg-acento text-3xl text-fondo shadow-lg shadow-acento/25 transition hover:bg-acento-claro focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        {abierto ? <MdClose aria-hidden="true" /> : <MdChat aria-hidden="true" />}
      </button>
    </div>
  );
};

export default AssistantChat;
