import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Mateito from "./Mateito.jsx";
import "./Asistente.css";

// Mismos límites que los servidores: mandar más solo agranda el pedido (con más de 100 KB dan 413)
const MAX_MENSAJES = 20;
const MAX_CARACTERES = 2000;

const SUGERENCIAS_GENERALES = [
  "Tengo 7 días en abril, ¿adónde voy?",
  "Quiero ver glaciares, ¿cómo lo armo?",
  "Un finde largo desde Buenos Aires",
];

const sugerenciasPara = (provincia) => [
  `Armame 4 días en ${provincia}`,
  `¿Cuándo conviene ir a ${provincia}?`,
  `¿Qué tengo que comer en ${provincia}?`,
];

/**
 * Chat con el asistente de viaje. Habla con /api/chat (ver server/index.js),
 * que recibe la conversación y devuelve la respuesta como texto en streaming.
 * Si se pasa `provincia`, el asistente se enfoca en esa provincia (o lugar).
 * `sugerencias` y `saludo` reemplazan las preguntas de ejemplo y la presentación por defecto.
 */
function Asistente({ provincia, sugerencias: propias, saludo }) {
  const [mensajes, setMensajes] = useState([]);
  const [texto, setTexto] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);
  const listaRef = useRef(null);
  const abortRef = useRef(null);

  useEffect(() => {
    const el = listaRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [mensajes]);

  // Cancelar la respuesta en curso si se desmonta el componente
  useEffect(() => () => abortRef.current?.abort(), []);

  async function enviar(contenido) {
    const limpio = contenido.trim();
    if (!limpio || cargando) return;

    const historial = [...mensajes, { role: "user", content: limpio }];
    setMensajes([...historial, { role: "assistant", content: "" }]);
    setTexto("");
    setError(null);
    setCargando(true);

    const controller = new AbortController();
    abortRef.current = controller;

    const messages = historial
      .slice(-MAX_MENSAJES)
      .map((m) => ({ ...m, content: m.content.slice(0, MAX_CARACTERES) }));

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages, provincia }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => null);
        // Sin JSON = respondió el proxy de Vite, no nuestro servidor (está apagado)
        throw new Error(
          data?.error ||
            "No pudimos contactar al asistente.",
        );
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let respuesta = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        respuesta += decoder.decode(value, { stream: true });
        setMensajes([...historial, { role: "assistant", content: respuesta }]);
      }
      if (!respuesta.trim()) throw new Error("El asistente no respondió. Probá de nuevo.");
    } catch (e) {
      if (e.name === "AbortError") return;
      setError(e.message);
      // Sacamos la burbuja vacía y devolvemos el texto al input para reintentar
      setMensajes(historial.slice(0, -1));
      setTexto(limpio);
    } finally {
      setCargando(false);
      abortRef.current = null;
    }
  }

  const sugerencias = propias ?? (provincia ? sugerenciasPara(provincia) : SUGERENCIAS_GENERALES);
  const ultimo = mensajes[mensajes.length - 1];
  const esperandoPrimerToken = cargando && ultimo?.role === "assistant" && !ultimo.content;

  // La presentación es solo visual: no se manda al servidor para respetar el
  // contrato de /api/chat (la conversación tiene que empezar con "user").
  const presentacion = saludo
    ? saludo
    : provincia
    ? `¡Buenas! Soy Mateito, tu compañero de ruta. Ya que andás pispeando ${provincia}, cebame una pregunta: te cuento qué ver, cuándo conviene ir, qué comer y cómo moverte.`
    : "¡Buenas! Soy Mateito, tu compañero de ruta en Vueltita Matera. Contame cuántos días tenés y qué te gusta, y te armo la vuelta por la Argentina: destinos, épocas, comidas y cómo moverte.";

  return (
    <div className="asis">
      <header className="asis-cabecera">
        <div className="asis-avatar-grande">
          <Mateito tamano={64} />
        </div>
        <div>
          <p className="asis-nombre">Mateito</p>
          <p className="asis-estado">
            <span className="asis-punto-vivo" aria-hidden="true" />
            {cargando ? "Cebando la respuesta…" : "Tu compañero de ruta"}
          </p>
        </div>
      </header>

      <div className="asis-lista" ref={listaRef} aria-live="polite">
        <div className="asis-fila asis-fila-assistant">
          <Mateito tamano={34} variante="cara" className="asis-avatar" />
          <div className="asis-msg asis-assistant asis-presentacion">{presentacion}</div>
        </div>

        {mensajes.length === 0 && (
          <div className="asis-chips">
            {sugerencias.map((s) => (
              <button key={s} type="button" className="asis-chip" onClick={() => enviar(s)}>
                {s}
              </button>
            ))}
          </div>
        )}

        {mensajes.map((m, i) => (
          <div key={i} className={`asis-fila asis-fila-${m.role}`}>
            {m.role === "assistant" && <Mateito tamano={34} variante="cara" className="asis-avatar" />}
            <div className={`asis-msg asis-${m.role}`}>
              {m.content ||
                (esperandoPrimerToken && i === mensajes.length - 1 ? (
                  <span className="asis-escribiendo" aria-label="Mateito está escribiendo">
                    <span />
                    <span />
                    <span />
                  </span>
                ) : null)}
            </div>
          </div>
        ))}
      </div>

      {error && (
        <p className="asis-error" role="alert">
          {error}
        </p>
      )}

      <form
        className="asis-form"
        onSubmit={(e) => {
          e.preventDefault();
          enviar(texto);
        }}
      >
        <label htmlFor="asis-input" className="visually-hidden">
          Tu mensaje
        </label>
        <textarea
          id="asis-input"
          rows={1}
          value={texto}
          maxLength={MAX_CARACTERES}
          placeholder="Preguntale a Mateito…"
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              enviar(texto);
            }
          }}
        />
        <button type="submit" className="asis-enviar" disabled={cargando || !texto.trim()}>
          {cargando ? "…" : "Enviar"}
        </button>
      </form>
      {/* Aviso obligado: los mensajes salen hacia un proveedor de IA */}
      <p className="asis-aviso">
        Mateito usa inteligencia artificial y puede equivocarse. No compartas datos personales.{" "}
        <Link to="/privacidad#asistente">Cómo tratamos tus mensajes</Link>
      </p>
    </div>
  );
}

export default Asistente;
