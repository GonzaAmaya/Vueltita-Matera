import { Link, useLocation } from "react-router-dom";
import "./Footer.css";

const SECCIONES = [
  { hash: "historia", texto: "Historia" },
  { hash: "mapa", texto: "Mapa de provincias" },
  { hash: "asistente", texto: "Asistente de viaje" },
];

function Footer() {
  const { pathname } = useLocation();
  const enHome = pathname === "/";
  // En una provincia, "Créditos" lleva directo a los de sus fotos
  const slugProvincia = pathname.match(/^\/provincia\/([^/]+)/)?.[1];
  const anio = new Date().getFullYear();

  const volverArriba = () => {
    const sinMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: sinMovimiento ? "auto" : "smooth" });
  };

  return (
    <footer className="pie">
      <div className="vm-wrap pie-grilla">
        <div className="pie-marca">
          <Link to="/" aria-label="Vueltita Matera, inicio">
            <img src="/logo_nav_claro.webp" alt="" className="pie-logo" width="55" height="58" />
          </Link>
          <p className="pie-nombre">Vueltita Matera</p>
          <p className="pie-lema">
            Una guía para recorrer la Argentina de punta a punta, con el mate siempre a mano.
          </p>
        </div>

        <nav className="pie-col" aria-label="Secciones del sitio">
          <h2 className="pie-titulo">Explorar</h2>
          <ul>
            <li>
              {/* El home no tiene ancla "#inicio": si ya estamos ahí, solo subimos */}
              <Link to="/" onClick={enHome ? volverArriba : undefined}>
                Inicio
              </Link>
            </li>
            {SECCIONES.map((s) => (
              <li key={s.hash}>
                {/* En el home los anclas las centra useLinksCentrados; afuera navegamos al home */}
                {enHome ? (
                  <a href={`#${s.hash}`}>{s.texto}</a>
                ) : (
                  <Link to={`/#${s.hash}`}>{s.texto}</Link>
                )}
              </li>
            ))}
            <li>
              <Link to="/malvinas">Islas Malvinas</Link>
            </li>
            <li>
              <Link to="/antartida">Antártida Argentina</Link>
            </li>
          </ul>
        </nav>

        <div className="pie-col">
          <h2 className="pie-titulo">Antes de viajar</h2>
          <p className="pie-aviso">
            La información es orientativa. Confirmá precios, horarios, rutas y reservas con
            fuentes oficiales antes de salir. El asistente usa inteligencia artificial y puede
            equivocarse.
          </p>
        </div>
      </div>

      <div className="vm-wrap pie-legal">
        <p>
          © {anio} Vueltita Matera. Todos los derechos reservados.
        </p>
        <p>Hecho en Argentina 🧉</p>
        <nav className="pie-enlaces" aria-label="Información del sitio">
          <Link to={slugProvincia ? `/creditos#${slugProvincia}` : "/creditos"} className="pie-creditos">
            Créditos
          </Link>
          <Link to="/privacidad" className="pie-creditos">
            Privacidad
          </Link>
          <Link to="/terminos" className="pie-creditos">
            Términos
          </Link>
        </nav>
        <button type="button" className="pie-arriba" onClick={volverArriba}>
          Volver arriba <span aria-hidden="true">↑</span>
        </button>
      </div>
    </footer>
  );
}

export default Footer;
