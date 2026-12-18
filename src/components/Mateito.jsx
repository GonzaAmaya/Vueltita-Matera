import "./Mateito.css";

// Fotos recortadas desde recursos/mateito.jpg (el original, fuera de public/ para no publicarlo)
const FOTOS = {
  retrato: "/mateito/mateito.webp", // cara y mate, para la cabecera
  cara: "/mateito/mateito-cara.webp", // recorte cerrado, para los avatares chicos
};

/**
 * Mateito: la cara del asistente. Es decorativo (el nombre ya figura al lado),
 * por eso el alt va vacío.
 */
function Mateito({ tamano = 48, variante = "retrato", className = "" }) {
  return (
    <img
      className={`mateito ${className}`}
      src={FOTOS[variante]}
      width={tamano}
      height={tamano}
      alt=""
      decoding="async"
    />
  );
}

export default Mateito;
