import { useEffect } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import SiluetaAustral from "../components/SiluetaAustral.jsx";
import Contador from "../components/Contador.jsx";
import Asistente from "../components/Asistente.jsx";
import { useReveal } from "../hooks/useReveal.js";
import datos from "../data/especiales/antartida.json";
import "./Antartida.css";

// Preguntas de ejemplo para el asistente, sobre el viaje y los lugares
const SUGERENCIAS = [
  "¿Cómo se viaja a la Antártida desde Ushuaia?",
  "¿Qué llevo para un crucero antártico?",
  "¿Qué fauna voy a ver y en qué época?",
];
const SALUDO =
  "¡Buenas! Soy Mateito. A la Antártida se llega en barco desde Ushuaia: preguntame cuándo conviene ir, qué llevar o cómo sumar unos días en Tierra del Fuego.";

// Página especial: estética de hielo y noche polar, con el mapa del sector,
// las bases permanentes y cómo se viaja desde Ushuaia.
function Antartida() {
  useReveal();

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = `${datos.nombre} · Vueltita Matera`;
  }, []);

  return (
    <>
      <Navbar />
      <main className="ant">
        <header className="ant-hero">
          {/* Decorado: aurora y nieve (se apagan con menos movimiento) */}
          <div className="ant-aurora" aria-hidden="true" />
          <div className="ant-nieve" aria-hidden="true" />
          <div className="vm-wrap ant-hero-grilla">
            <div>
              <span className="ant-eyebrow ant-entra">{datos.eyebrow}</span>
              <h1 className="ant-titulo ant-entra" style={{ "--i": 1 }}>
                {datos.titulo}
              </h1>
              <p className="ant-bajada ant-entra" style={{ "--i": 2 }}>
                {datos.bajada}
              </p>
            </div>
            <figure className="ant-mapa">
              <SiluetaAustral zona="antartida" className="ant-silueta" />
              {/* Norte arriba: el meridiano 74° O queda a la izquierda y el vértice de abajo es el Polo */}
              <figcaption>
                <span>74° O</span>
                <span>Polo Sur</span>
                <span>25° O</span>
              </figcaption>
            </figure>
          </div>

          <dl className="vm-wrap ant-cifras">
            {datos.cifras.map((c, i) => (
              <div key={c.texto} className="ant-entra" style={{ "--i": i + 3 }}>
                <dt>
                  <Contador valor={c.valor} />
                </dt>
                <dd>{c.texto}</dd>
              </div>
            ))}
          </dl>
        </header>

        <section className="vm-wrap ant-intro" data-reveal>
          <p>{datos.intro}</p>
        </section>

        <section className="ant-bases" aria-labelledby="ant-bases-titulo">
          <div className="vm-wrap">
            <h2 id="ant-bases-titulo" className="ant-h2" data-reveal>
              Seis bases, todo el año
            </h2>
            <ul className="ant-bases-grilla">
              {datos.bases.map((b, i) => (
                <li key={b.nombre} className="ant-base" data-reveal style={{ "--d": i % 3 }}>
                  <span className="ant-base-num" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3>{b.nombre}</h3>
                  <span className="ant-base-lugar">{b.lugar}</span>
                  <p>{b.texto}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="ant-hitos" aria-labelledby="ant-hitos-titulo">
          <div className="vm-wrap">
            <h2 id="ant-hitos-titulo" className="ant-h2" data-reveal>
              Más de un siglo en el hielo
            </h2>
            <ol className="ant-hitos-lista">
              {datos.hitos.map((h, i) => (
                <li key={h.anio} data-reveal style={{ "--d": i }}>
                  <span className="ant-hito-anio">{h.anio}</span>
                  <p>{h.texto}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="ant-viajar" aria-labelledby="ant-viajar-titulo">
          <div className="vm-wrap ant-viajar-grilla">
            <div data-reveal>
              <h2 id="ant-viajar-titulo" className="ant-h2">
                {datos.viajar.titulo}
              </h2>
              <p className="ant-viajar-texto">{datos.viajar.texto}</p>
              <Link to="/provincia/tierra-del-fuego" className="ant-boton">
                Conocé Tierra del Fuego
              </Link>
            </div>
            <dl className="ant-puntos">
              {datos.viajar.puntos.map((p, i) => (
                <div key={p.titulo} data-reveal style={{ "--d": i + 1 }}>
                  <dt>{p.titulo}</dt>
                  <dd>{p.texto}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="asistente" className="ant-asistente" aria-labelledby="ant-asistente-titulo">
          <div className="vm-wrap ant-asistente-grilla">
            <div data-reveal>
              <span className="ant-eyebrow">Asistente de viaje</span>
              <h2 id="ant-asistente-titulo" className="ant-h2">
                ¿Te animás al hielo?
              </h2>
              <p className="ant-asistente-texto">
                Preguntale a Mateito cómo combinar Ushuaia con un viaje antártico, qué llevar o
                cuándo conviene ir.
              </p>
            </div>
            <div className="ant-asistente-chat" data-reveal style={{ "--d": 1 }}>
              <Asistente provincia={datos.nombre} sugerencias={SUGERENCIAS} saludo={SALUDO} />
            </div>
          </div>
        </section>

        <section className="ant-fauna" aria-labelledby="ant-fauna-titulo">
          <div className="vm-wrap ant-fauna-grilla">
            <div data-reveal>
              <h2 id="ant-fauna-titulo" className="ant-h2">
                Quiénes viven ahí
              </h2>
              <ul className="ant-chips">
                {datos.fauna.map((f, i) => (
                  <li key={f} style={{ "--i": i }}>
                    {f}
                  </li>
                ))}
              </ul>
            </div>
            <aside className="ant-fecha" data-reveal style={{ "--d": 1 }}>
              <span className="ant-fecha-dia">{datos.fecha.fecha}</span>
              <h3>{datos.fecha.titulo}</h3>
              <p>{datos.fecha.texto}</p>
              <Link to="/malvinas" className="ant-link">
                Islas Malvinas →
              </Link>
            </aside>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

export default Antartida;
