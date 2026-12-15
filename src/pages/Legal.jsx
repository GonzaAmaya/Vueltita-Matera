import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import legal from "../data/legal.json";
import { irASeccion } from "../utils/irASeccion.js";
import "./Legal.css";

const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

function fechaLarga(iso) {
  const [anio, mes, dia] = iso.split("-").map(Number);
  return `${dia} de ${MESES[mes - 1]} de ${anio}`;
}

// Reemplaza {contacto} y {proveedorIA} dentro de los textos del JSON
function ConDatos({ texto }) {
  return texto.split(/(\{contacto\}|\{proveedorIA\})/).map((parte, i) => {
    if (parte === "{proveedorIA}") return legal.proveedorIA;
    if (parte === "{contacto}") {
      return legal.contacto ? (
        <a key={i} href={`mailto:${legal.contacto}`}>
          {legal.contacto}
        </a>
      ) : (
        // Falta completar: el build también avisa (vite-plugins/seo.js)
        <mark key={i} className="legal-falta">
          [contacto: completar en src/data/legal.json]
        </mark>
      );
    }
    return parte;
  });
}

function Enlace({ texto, url }) {
  if (url.startsWith("/")) return <Link to={url}>{texto}</Link>;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer">
      {texto}
    </a>
  );
}

/**
 * Política de privacidad y términos de uso. El contenido está en src/data/legal.json
 * (`tipo` es "privacidad" o "terminos").
 */
function Legal({ tipo }) {
  const pagina = legal[tipo];
  const otra = legal[tipo === "privacidad" ? "terminos" : "privacidad"];
  const { hash } = useLocation();

  useEffect(() => {
    document.title = `${pagina.titulo} · Vueltita Matera`;
    // Desde el chat se llega con /privacidad#asistente
    if (hash) irASeccion(hash.slice(1), { suave: false });
    else window.scrollTo(0, 0);
  }, [pagina, hash]);

  return (
    <>
      <Navbar />
      <main className="legal">
        <header className="legal-cabecera">
          <div className="vm-wrap">
            <span className="vm-eyebrow">{pagina.eyebrow}</span>
            <h1 className="vm-titulo">{pagina.titulo}</h1>
            <p className="legal-fecha">
              Última actualización: <time dateTime={legal.actualizado}>{fechaLarga(legal.actualizado)}</time>
            </p>
          </div>
        </header>

        <div className="vm-wrap legal-cuerpo">
          <section className="legal-resumen" aria-labelledby="legal-resumen-titulo">
            <h2 id="legal-resumen-titulo">En pocas palabras</h2>
            <ul>
              {pagina.resumen.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </section>

          <div className="legal-grilla">
            <nav className="legal-indice" aria-label="Contenido de la página">
              <p className="legal-indice-titulo">Contenido</p>
              <ol>
                {pagina.secciones.map((s) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`}>{s.titulo}</a>
                  </li>
                ))}
              </ol>
            </nav>

            <div className="legal-secciones">
              {pagina.secciones.map((s, i) => (
                <section key={s.id} id={s.id} className="legal-seccion">
                  <h2>
                    <span className="legal-num" aria-hidden="true">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {s.titulo}
                  </h2>
                  {s.parrafos.map((p) => (
                    <p key={p}>
                      <ConDatos texto={p} />
                    </p>
                  ))}
                  {s.lista && (
                    <ul>
                      {s.lista.map((item) => (
                        <li key={item}>
                          <ConDatos texto={item} />
                        </li>
                      ))}
                    </ul>
                  )}
                  {s.parrafosFinales?.map((p) => (
                    <p key={p}>
                      <ConDatos texto={p} />
                    </p>
                  ))}
                  {s.enlaces && (
                    <p className="legal-enlaces">
                      {s.enlaces.map((e) => (
                        <Enlace key={e.url} {...e} />
                      ))}
                    </p>
                  )}
                </section>
              ))}

              <p className="legal-otra">
                Ver también: <Link to={`/${otra.slug}`}>{otra.titulo}</Link>
              </p>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

export default Legal;
