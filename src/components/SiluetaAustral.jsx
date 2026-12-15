import { MAPA_AUSTRAL } from "../data/mapaAustral.js";

// Reusa la geometría del mapa del home (scripts/generarMapaAustral.mjs) en grande:
// el viewBox se ajusta a la zona pedida. Los paths son absolutos (M/L/Z).
function cajaDe(...cadenas) {
  const nums = cadenas.join(" ").match(/-?\d+(?:\.\d+)?/g).map(Number);
  const xs = nums.filter((_, i) => i % 2 === 0);
  const ys = nums.filter((_, i) => i % 2 === 1);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

function viewBox([x1, y1, x2, y2], margen) {
  return `${x1 - margen} ${y1 - margen} ${x2 - x1 + margen * 2} ${y2 - y1 + margen * 2}`;
}

const { malvinas, antartida } = MAPA_AUSTRAL;
const CAJA_MALVINAS = cajaDe(malvinas.d);
const CAJA_ANTARTIDA = cajaDe(antartida.limite, antartida.tierra, antartida.islas);

function SiluetaAustral({ zona, className = "" }) {
  if (zona === "malvinas") {
    return (
      <svg viewBox={viewBox(CAJA_MALVINAS, 2)} className={className} aria-hidden="true">
        <path d={malvinas.d} pathLength="1" />
      </svg>
    );
  }
  return (
    <svg viewBox={viewBox(CAJA_ANTARTIDA, 3)} className={className} aria-hidden="true">
      {/* Límite del sector: meridianos 25° O y 74° O hasta el paralelo 60° S */}
      <polygon className="silueta-limite" points={antartida.limite} pathLength="1" />
      <path d={antartida.tierra} />
      <path d={antartida.islas} />
    </svg>
  );
}

export default SiluetaAustral;
