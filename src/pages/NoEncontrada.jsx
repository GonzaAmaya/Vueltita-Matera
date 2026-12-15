import { useEffect } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import "./NoEncontrada.css";

function NoEncontrada() {
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = "Página no encontrada · Vueltita Matera";

    // El servidor devuelve 200 para cualquier ruta (SPA): esto evita que
    // los buscadores indexen URLs inexistentes como si fueran el sitio.
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex";
    document.head.appendChild(robots);

    // index.html trae el canonical del inicio: junto al noindex confundiría a Google
    const canonical = document.querySelector('link[rel="canonical"]');
    canonical?.remove();

    return () => {
      robots.remove();
      if (canonical) document.head.appendChild(canonical);
    };
  }, []);

  return (
    <>
      <Navbar />
      <main className="noenc">
        <div className="vm-wrap noenc-contenido">
          <span className="noenc-numero" aria-hidden="true">
            404
          </span>
          <span className="vm-eyebrow">Página no encontrada</span>
          <h1 className="vm-titulo">Te fuiste de ruta</h1>
          <p>
            La página que buscás no existe o cambió de lugar. Volvé al inicio o
            elegí una provincia en el mapa.
          </p>
          <div className="noenc-acciones">
            <Link to="/" className="noenc-boton">
              Ir al inicio
            </Link>
            <Link to="/#mapa" className="noenc-link">
              Ver el mapa →
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

export default NoEncontrada;
