import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import { provincias } from "../data/provincias.js";
import creditos from "../data/creditos.json";
import { irASeccion } from "../utils/irASeccion.js";
import "./Creditos.css";

// Las licencias CC piden autor, fuente, licencia y aclarar si la obra se modificó.
function Credito({ etiqueta, credito }) {
  return (
    <li className="cred-item">
      <span className="cred-etiqueta">{etiqueta}</span>
      <span className="cred-detalle">
        {credito.fuente ? (
          <a href={credito.fuente} target="_blank" rel="noopener noreferrer">
            {credito.titulo}
          </a>
        ) : (
          credito.titulo
        )}
        {credito.autor && <> · {credito.autor}</>}
        {credito.licencia && (
          <>
            {" · "}
            {credito.licenciaUrl ? (
              <a href={credito.licenciaUrl} target="_blank" rel="noopener noreferrer">
                {credito.licencia}
              </a>
            ) : (
              credito.licencia
            )}
          </>
        )}
        {credito.cambios && <span className="cred-cambios"> · {credito.cambios}</span>}
      </span>
    </li>
  );
}

function Creditos() {
  const { hash } = useLocation();

  useEffect(() => {
    document.title = "Créditos de imágenes · Vueltita Matera";
    // Desde una provincia se llega con /creditos#<slug>
    if (hash) irASeccion(hash.slice(1), { suave: false });
    else window.scrollTo(0, 0);
  }, [hash]);

  const lista = Object.values(provincias).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  const generales = creditos.sitio ?? [];

  return (
    <>
      <Navbar />
      <main className="cred">
        <header className="cred-cabecera">
          <div className="vm-wrap">
            <span className="vm-eyebrow">Atribuciones</span>
            <h1 className="vm-titulo">Créditos de imágenes</h1>
            <p>
              Las fotos del sitio son de sus autores y se usan bajo las licencias indicadas en cada
              caso, en su mayoría de{" "}
              <a href="https://commons.wikimedia.org" target="_blank" rel="noopener noreferrer">
                Wikimedia Commons
              </a>
              . Todas fueron redimensionadas y convertidas a WebP; algunas, además, recortadas.
            </p>
          </div>
        </header>

        <div className="vm-wrap cred-cuerpo">
          {generales.length > 0 && (
            <section className="cred-grupo" id="sitio">
              <h2>Sitio</h2>
              <ul>
                {generales.map((c) => (
                  <Credito key={c.archivo} etiqueta={c.etiqueta} credito={c} />
                ))}
              </ul>
            </section>
          )}

          {lista.map((p) => {
            const items = [
              { etiqueta: "Portada", imagen: p.hero },
              ...p.lugares.map((l) => ({ etiqueta: l.nombre, imagen: l.imagen })),
            ].filter((i) => creditos.imagenes[i.imagen]);
            if (!items.length) return null;
            return (
              <section className="cred-grupo" id={p.slug} key={p.slug}>
                <h2>
                  <Link to={`/provincia/${p.slug}`}>{p.nombre}</Link>
                </h2>
                <ul>
                  {items.map((i) => (
                    <Credito key={i.imagen} etiqueta={i.etiqueta} credito={creditos.imagenes[i.imagen]} />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </main>
      <Footer />
    </>
  );
}

export default Creditos;
