import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./ProvinciaNav.css";

/**
 * Navbar propio de cada provincia: reemplaza al navbar general en
 * /provincia/:slug. Tiene el logo (vuelve al inicio), el nombre de la
 * provincia y los links a sus secciones, marcando la que se está leyendo.
 * `secciones`: [{ id, texto }], en el mismo orden en que aparecen en la página.
 */
function ProvinciaNav({ nombre, secciones }) {
  const [activa, setActiva] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const [menuAbierto, setMenuAbierto] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Sección activa: la que cruza la franja central de la pantalla
  useEffect(() => {
    const elementos = secciones
      .map((s) => document.getElementById(s.id))
      .filter(Boolean);
    if (!elementos.length || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(
      (entradas) => {
        for (const entrada of entradas) {
          if (entrada.isIntersecting) setActiva(entrada.target.id);
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    elementos.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [secciones]);

  // Escape cierra el menú del celular
  useEffect(() => {
    if (!menuAbierto) return;
    const alApretar = (e) => e.key === "Escape" && setMenuAbierto(false);
    document.addEventListener("keydown", alApretar);
    return () => document.removeEventListener("keydown", alApretar);
  }, [menuAbierto]);

  const cerrar = () => setMenuAbierto(false);

  return (
    <nav
      className={`prov-nav ${scrolled || menuAbierto ? "prov-nav--scrolled" : ""}`}
      aria-label={`Secciones de ${nombre}`}
    >
      <Link to="/" className="prov-nav-logo" onClick={cerrar} aria-label="Vueltita Matera, inicio">
        <img src="/logo_nav_claro.webp" alt="Vueltita Matera" />
      </Link>

      <a href="#inicio" className="prov-nav-nombre" onClick={cerrar}>
        {nombre}
      </a>

      <button
        type="button"
        className="prov-nav-hamburguesa"
        aria-expanded={menuAbierto}
        aria-controls="prov-nav-menu"
        aria-label={menuAbierto ? "Cerrar menú" : "Abrir menú"}
        onClick={() => setMenuAbierto((v) => !v)}
      >
        {menuAbierto ? "✕" : "☰"}
      </button>

      <ul id="prov-nav-menu" className={`prov-nav-lista ${menuAbierto ? "abierto" : ""}`}>
        {secciones.map((s) => (
          <li key={s.id}>
            <a
              href={`#${s.id}`}
              className={`prov-nav-link${s.id === "asistente" ? " prov-nav-link--cta" : ""}`}
              aria-current={activa === s.id ? "location" : undefined}
              onClick={cerrar}
            >
              {s.texto}
            </a>
          </li>
        ))}
        <li>
          <Link to="/#mapa" className="prov-nav-link prov-nav-link--volver" onClick={cerrar}>
            Otras provincias
          </Link>
        </li>
      </ul>
    </nav>
  );
}

export default ProvinciaNav;
