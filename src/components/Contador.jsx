import { useEffect, useRef, useState } from "react";

const sinMovimiento = () =>
  typeof window === "undefined" ||
  !("IntersectionObserver" in window) ||
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Los años arrancan cerca (contar desde 0 hasta 1833 no se lee como año)
const inicioDe = (n) => (n >= 1000 ? n - 80 : 0);

/**
 * Número que cuenta hasta su valor cuando entra en pantalla.
 * Si el valor no es un entero (o se pide menos movimiento) se muestra tal cual.
 */
function Contador({ valor }) {
  const fin = /^\d+$/.test(String(valor)) ? Number(valor) : null;
  const ref = useRef(null);
  const [actual, setActual] = useState(() =>
    fin === null || sinMovimiento() ? fin : inicioDe(fin),
  );

  useEffect(() => {
    if (fin === null || sinMovimiento()) return;
    const el = ref.current;
    let raf = 0;
    const observer = new IntersectionObserver(
      ([entrada]) => {
        if (!entrada.isIntersecting) return;
        observer.disconnect();
        const desde = inicioDe(fin);
        const t0 = performance.now();
        const duracion = 1400;
        const paso = (t) => {
          const p = Math.min(1, (t - t0) / duracion);
          // ease-out: arranca rápido y frena al llegar
          setActual(Math.round(desde + (fin - desde) * (1 - (1 - p) ** 3)));
          if (p < 1) raf = requestAnimationFrame(paso);
        };
        raf = requestAnimationFrame(paso);
      },
      { threshold: 0.6 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [fin]);

  return (
    <span ref={ref}>
      {/* El lector de pantalla lee solo el valor final, no la cuenta */}
      <span aria-hidden="true">{fin === null ? valor : actual}</span>
      <span className="visually-hidden">{valor}</span>
    </span>
  );
}

export default Contador;
