import { useEffect } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import SiluetaAustral from "../components/SiluetaAustral.jsx";
import Contador from "../components/Contador.jsx";
import Asistente from "../components/Asistente.jsx";
import { useReveal } from "../hooks/useReveal.js";
import datos from "../data/especiales/malvinas.json";
import "./Malvinas.css";

// Preguntas de ejemplo para el asistente, sobre los lugares de memoria
const SUGERENCIAS = [
  "¿Cómo visito el Museo Malvinas en Buenos Aires?",
  "Quiero ir a la vigilia del 2 de abril en Río Grande",
  "Armame un recorrido por los lugares de memoria",
];
const SALUDO =
  "¡Buenas! Soy Mateito. Si querés recorrer los lugares de memoria de Malvinas en el continente, preguntame: te ayudo a armar la visita, cuándo conviene ir y cómo llegar.";

// Página especial, distinta de las landings de provincia: tono editorial,
// línea de tiempo y lugares de memoria en el continente (no es una guía de viaje).
function Malvinas() {
  useReveal();

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = `${datos.nombre} · Vueltita Matera`;
  }, []);

  return (
    <>
      <Navbar />
      <main className="malv">
        <header className="malv-hero">
          <div className="vm-wrap malv-hero-grilla">
            <div className="malv-hero-texto">
              <span className="malv-eyebrow malv-entra">{datos.eyebrow}</span>
              <h1 className="malv-titulo malv-entra" style={{ "--i": 1 }}>
                {datos.titulo}
              </h1>
              <p className="malv-bajada malv-entra" style={{ "--i": 2 }}>
                {datos.bajada}
              </p>
            </div>
            <SiluetaAustral zona="malvinas" className="malv-silueta" />
          </div>

          <dl className="vm-wrap malv-cifras">
            {datos.cifras.map((c, i) => (
              <div key={c.texto} className="malv-cifra malv-entra" style={{ "--i": i + 3 }}>
                <dt>
                  <Contador valor={c.valor} />
                </dt>
                <dd>{c.texto}</dd>
              </div>
            ))}
          </dl>
        </header>

        <section className="vm-wrap malv-intro" data-reveal>
          <p>{datos.intro}</p>
        </section>

        <section className="malv-linea" aria-labelledby="malv-linea-titulo">
          <div className="vm-wrap">
            <h2 id="malv-linea-titulo" className="malv-h2" data-reveal>
              Dos siglos de historia
            </h2>
            <ol className="malv-hitos">
              {datos.linea.map((h) => (
                <li key={h.anio + h.titulo} className="malv-hito" data-reveal>
                  <span className="malv-anio">{h.anio}</span>
                  <div>
                    <h3>{h.titulo}</h3>
                    <p>{h.texto}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="malv-fechas" aria-labelledby="malv-fechas-titulo">
          <div className="vm-wrap">
            <h2 id="malv-fechas-titulo" className="malv-h2" data-reveal>
              Fechas para recordar
            </h2>
            <ul className="malv-fechas-lista">
              {datos.fechas.map((f, i) => (
                <li key={f.fecha} data-reveal style={{ "--d": i }}>
                  <span className="malv-fecha">{f.fecha}</span>
                  <h3>{f.titulo}</h3>
                  <p>{f.texto}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="malv-lugares" aria-labelledby="malv-lugares-titulo">
          <div className="vm-wrap">
            <div className="malv-lugares-cabecera" data-reveal>
              <h2 id="malv-lugares-titulo" className="malv-h2">
                Malvinas en el continente
              </h2>
              <p>Lugares de memoria que podés visitar sin salir del país.</p>
            </div>
            <ol className="malv-lugares-lista">
              {datos.lugares.map((l, i) => (
                <li key={l.nombre} data-reveal style={{ "--d": i % 2 }}>
                  <span className="malv-lugar-num" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <span className="malv-lugar-ciudad">{l.ciudad}</span>
                    <h3>{l.nombre}</h3>
                    <p>{l.texto}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="asistente" className="malv-asistente" aria-labelledby="malv-asistente-titulo">
          <div className="vm-wrap malv-asistente-grilla">
            <div data-reveal>
              <span className="malv-eyebrow">Asistente de viaje</span>
              <h2 id="malv-asistente-titulo" className="malv-h2">
                Planeá tu visita
              </h2>
              <p className="malv-asistente-texto">
                Si querés conocer los lugares de memoria (el Museo Malvinas, el monumento de
                Retiro o la vigilia en Río Grande), Mateito te ayuda a armar el recorrido.
              </p>
            </div>
            <div className="malv-asistente-chat" data-reveal style={{ "--d": 1 }}>
              <Asistente provincia={datos.nombre} sugerencias={SUGERENCIAS} saludo={SALUDO} />
            </div>
          </div>
        </section>

        <section className="malv-cierre">
          <div className="vm-wrap" data-reveal>
            <p className="malv-cierre-texto">{datos.cierre}</p>
            <div className="malv-acciones">
              <Link to="/provincia/tierra-del-fuego" className="malv-boton">
                Conocé Tierra del Fuego
              </Link>
              <Link to="/antartida" className="malv-link">
                Antártida Argentina →
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

export default Malvinas;
