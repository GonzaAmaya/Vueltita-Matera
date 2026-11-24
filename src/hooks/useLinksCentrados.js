import { useEffect } from "react";
import { irASeccion } from "../utils/irASeccion.js";

/**
 * Todos los links internos de la página (#mapa, #lugares, …) centran su
 * sección debajo del navbar (ver irASeccion) en vez del salto nativo.
 */
export function useLinksCentrados() {
  useEffect(() => {
    const alHacerClick = (e) => {
      const link = e.target.closest('a[href^="#"]');
      if (!link || e.defaultPrevented) return;
      const id = link.getAttribute("href").slice(1);
      if (irASeccion(id)) {
        e.preventDefault();
        // Actualiza la URL sin que el navegador haga su propio salto
        window.history.replaceState(window.history.state, "", `#${id}`);
      }
    };
    document.addEventListener("click", alHacerClick);
    return () => document.removeEventListener("click", alHacerClick);
  }, []);
}
