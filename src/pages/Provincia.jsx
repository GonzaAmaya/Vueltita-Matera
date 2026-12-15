import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import ProvinciaLanding from "../components/ProvinciaLanding.jsx";
import Asistente from "../components/Asistente.jsx";
import Footer from "../components/Footer.jsx";
import NoEncontrada from "./NoEncontrada.jsx";
import { provincias } from "../data/provincias.js";
import { PROVINCIAS_MAPA } from "../data/mapaPaths.js";
import { useLinksCentrados } from "../hooks/useLinksCentrados.js";
import { useReveal } from "../hooks/useReveal.js";
import "./Provincia.css";

function Provincia() {
  const { slug } = useParams();
  const provincia = provincias[slug];
  const enMapa = PROVINCIAS_MAPA.find((p) => p.slug === slug);
  useLinksCentrados();
  useReveal(slug);

  useEffect(() => {
    window.scrollTo(0, 0);
    // Sin nombre, el título lo pone NoEncontrada (su efecto corre antes que este)
    const nombre = provincia?.nombre ?? enMapa?.nombre;
    if (nombre) document.title = `${nombre} · Vueltita Matera`;
  }, [slug, provincia, enMapa]);

  if (provincia) {
    return (
      <>
        {/* La provincia trae su propio navbar (ProvinciaNav, dentro de ProvinciaLanding) */}
        {/* key: al pasar de una provincia a otra se rearma todo y las animaciones arrancan de nuevo */}
        <ProvinciaLanding
          key={slug}
          provincia={provincia}
          asistente={<Asistente provincia={provincia.nombre} />}
        />
      </>
    );
  }

  // Slug que no es ninguna jurisdicción: misma página 404 que el resto del sitio.
  if (!enMapa) return <NoEncontrada />;

  // Provincia que existe en el mapa pero todavía no tiene su página.
  return (
    <>
      <Navbar />
      <main className="prox">
        <div className="vm-wrap prox-contenido">
          <span className="vm-eyebrow">Próximamente</span>
          <h1 className="vm-titulo">{enMapa.nombre}</h1>
          <p>
            Estamos armando la guía de {enMapa.nombre}. Mientras tanto, el asistente ya te puede
            ayudar a planear el viaje.
          </p>
          <Link to="/#mapa" className="prox-volver">
            ← Volver al mapa
          </Link>
          <div className="prox-asistente">
            <Asistente provincia={enMapa.nombre} />
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

export default Provincia;
