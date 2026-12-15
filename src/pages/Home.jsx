import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import Hero from "../components/Hero.jsx";
import Historia from "../components/Historia.jsx";
import Mapa from "../components/Mapa.jsx";
import Asistente from "../components/Asistente.jsx";
import Footer from "../components/Footer.jsx";
import { useReveal } from "../hooks/useReveal.js";
import { irASeccion } from "../utils/irASeccion.js";
import { useLinksCentrados } from "../hooks/useLinksCentrados.js";
import "./Home.css";

function Home() {
  const { hash } = useLocation();
  useReveal();

  // Al volver desde una provincia con /#mapa, vamos directo a la sección.
  // Al volver desde otra página, la pestaña conserva su título: lo reponemos
  useEffect(() => {
    document.title = "Vueltita Matera · Turismo argentino";
  }, []);

  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return;
    }
    irASeccion(hash.slice(1), { suave: false });
  }, [hash]);

  useLinksCentrados();

  return (
    <>
      <Navbar />
      <main className="home">
        <Hero />
        <Historia />
        <Mapa />
        <section id="asistente" className="home-asistente">
          {/* En escritorio, texto a la izquierda y chat a la derecha (espejo del mapa) */}
          <div className="vm-wrap home-asistente-grilla">
            <div className="home-asistente-texto">
              <div data-reveal>
                <span className="vm-eyebrow">Asistente de viaje</span>
                <h2 className="vm-titulo">¿No sabés por dónde arrancar?</h2>
              </div>
              <p className="home-asistente-intro" data-reveal style={{ "--d": 1 }}>
                Contale cuántos días tenés, en qué época viajás y qué te gusta. Te
                propone destinos y un recorrido posible.
              </p>
              <ul className="home-asistente-lista" data-reveal style={{ "--d": 2 }}>
                <li>Destinos y recorridos según tus días</li>
                <li>La mejor época para cada lugar</li>
                <li>Qué comer y cómo moverte</li>
              </ul>
            </div>
            <div className="home-asistente-chat" data-reveal style={{ "--d": 2 }}>
              <Asistente />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

export default Home;
