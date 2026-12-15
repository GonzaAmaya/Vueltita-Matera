// Genera src/data/mapaAustral.js: Islas Malvinas y el recuadro de la Antártida Argentina
// para el mapa del home, a partir de Natural Earth 1:50m (dominio público).
//
// Uso (una sola vez; el resultado se commitea):
//   curl -L -o paises50.geojson https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson
//   curl -L -o hielo50.geojson https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_antarctic_ice_shelves_polys.geojson
//   node scripts/generarMapaAustral.mjs paises50.geojson hielo50.geojson
//
// Las barreras de hielo (Ronne-Filchner, Larsen) van aparte en Natural Earth; sin ellas el
// mar de Weddell queda como un hueco y el sector no se parece al de los mapas oficiales.
//
// - Malvinas: misma proyección que mapaPaths.js (Mercator). La escala y el desplazamiento se
//   calculan ajustando el contorno de Argentina de Natural Earth a los paths del mapa.
// - Antártida: proyección polar estereográfica (en Mercator el sector sería enorme y deforme),
//   recortada al sector argentino (meridianos 25° O y 74° O, al sur de los 60° S), más las
//   Georgias y Sandwich del Sur, dentro de un recuadro sobre el Atlántico.
import fs from "node:fs";
import { PROVINCIAS_MAPA } from "../src/data/mapaPaths.js";

const ne = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const hielo = JSON.parse(fs.readFileSync(process.argv[3], "utf8"));
const pais = (a3) => ne.features.find((f) => f.properties.ADM0_A3 === a3);
const anillos = (f) =>
  (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates).map((p) => p[0]);

// Recuadro de la Antártida (coordenadas del viewBox del mapa): océano libre al este de Santa Cruz
const RECUADRO = { x: 548, y: 598, ancho: 164, alto: 212 };
const ALTO_ETIQUETA = 16;
const SECTOR = { oeste: -74, este: -25, limite: -60 };

// ---------- utilidades ----------

function puntosSvg(d) {
  const t = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g);
  let x = 0, y = 0, c = "", sx = 0, sy = 0, i = 0;
  const out = [];
  const n = () => parseFloat(t[i++]);
  while (i < t.length) {
    if (/[a-zA-Z]/.test(t[i])) {
      c = t[i++];
      if (c === "z" || c === "Z") { x = sx; y = sy; continue; }
    }
    switch (c) {
      case "m": x += n(); y += n(); sx = x; sy = y; c = "l"; break;
      case "M": x = n(); y = n(); sx = x; sy = y; c = "L"; break;
      case "l": x += n(); y += n(); break;
      case "L": x = n(); y = n(); break;
      case "h": x += n(); break;
      case "H": x = n(); break;
      case "v": y += n(); break;
      case "V": y = n(); break;
      default: throw new Error(`Comando SVG no soportado: ${c}`);
    }
    out.push([x, y]);
  }
  return out;
}

const caja = (pts) =>
  pts.reduce(
    (b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)],
    [Infinity, Infinity, -Infinity, -Infinity],
  );

// Douglas-Peucker: saca vértices que no se notan a este tamaño
function simplificar(pts, tol) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts.at(-1)];
  let max = 0, idx = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const largo = Math.hypot(dx, dy) || 1;
    const dist = Math.abs(dy * x - dx * y + b[0] * a[1] - b[1] * a[0]) / largo;
    if (dist > max) { max = dist; idx = i; }
  }
  if (max <= tol) return [a, b];
  return [...simplificar(pts.slice(0, idx + 1), tol).slice(0, -1), ...simplificar(pts.slice(idx), tol)];
}

// En un anillo cerrado el primer y el último punto coinciden: Douglas-Peucker no tiene recta
// de referencia. Se parte en dos mitades por el punto más lejano al inicio.
function simplificarAnillo(anillo, tol) {
  const a = anillo.at(-1)[0] === anillo[0][0] && anillo.at(-1)[1] === anillo[0][1] ? anillo.slice(0, -1) : anillo;
  if (a.length < 4) return a;
  let lejos = 1, max = 0;
  a.forEach(([x, y], i) => {
    const d = Math.hypot(x - a[0][0], y - a[0][1]);
    if (d > max) { max = d; lejos = i; }
  });
  return [...simplificar(a.slice(0, lejos + 1), tol).slice(0, -1), ...simplificar([...a.slice(lejos), a[0]], tol).slice(0, -1)];
}

const r1 = (v) => Math.round(v * 10) / 10;
function aPath(anillosPx, tol) {
  return anillosPx
    .map((a) => simplificarAnillo(a, tol))
    .filter((a) => a.length >= 3 && Math.abs(area(a)) > 0.3) // islotes invisibles afuera
    .map((a) => "M" + a.map(([x, y]) => `${r1(x)} ${r1(y)}`).join("L") + "Z")
    .join("");
}
const area = (a) => a.reduce((s, [x, y], i) => { const [x2, y2] = a[(i + 1) % a.length]; return s + x * y2 - x2 * y; }, 0) / 2;

// Sutherland-Hodgman contra un polígono convexo (el sector es una cuña de 49°)
function recortar(anillo, clip) {
  // Vale en cualquier sentido de giro del polígono de recorte
  const sentido = Math.sign(area(clip));
  let salida = anillo;
  for (let i = 0; i < clip.length; i++) {
    const [p, q] = [clip[i], clip[(i + 1) % clip.length]];
    const adentro = ([x, y]) => sentido * ((q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])) >= 0;
    const corte = (a, b) => {
      const [x1, y1, x2, y2, x3, y3, x4, y4] = [...a, ...b, ...p, ...q];
      const den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
      const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / den;
      return [x1 + t * (x2 - x1), y1 + t * (y2 - y1)];
    };
    const entrada = salida;
    salida = [];
    for (let j = 0; j < entrada.length; j++) {
      const [a, b] = [entrada[j], entrada[(j + 1) % entrada.length]];
      if (adentro(b)) {
        if (!adentro(a)) salida.push(corte(a, b));
        salida.push(b);
      } else if (adentro(a)) salida.push(corte(a, b));
    }
    if (!salida.length) break;
  }
  return salida;
}

// ---------- Malvinas (Mercator, como el resto del mapa) ----------

const mercator = ([lon, lat]) => [lon, -Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * (180 / Math.PI)];
const cajaSvg = caja(PROVINCIAS_MAPA.flatMap((p) => puntosSvg(p.d)));
const cajaGeo = caja(anillos(pais("ARG")).flat().map(mercator));
const escala = (cajaSvg[2] - cajaSvg[0]) / (cajaGeo[2] - cajaGeo[0]);
const aMapa = (ll) => {
  const [x, y] = mercator(ll);
  return [cajaSvg[0] + (x - cajaGeo[0]) * escala, cajaSvg[1] + (y - cajaGeo[1]) * escala];
};

// Control: CABA tiene que caer sobre su path (centro ≈ 607, 349)
const control = aMapa([-58.44, -34.61]);
if (Math.hypot(control[0] - 607.3, control[1] - 348.8) > 3) {
  throw new Error(`El ajuste de proyección no coincide con el mapa (CABA en ${control})`);
}

const malvinasPx = anillos(pais("FLK")).map((a) => a.map(aMapa));
const cajaMalvinas = caja(malvinasPx.flat());

// ---------- Antártida (polar estereográfica centrada en el sector) ----------

const centro = (SECTOR.oeste + SECTOR.este) / 2;
const polar = ([lon, lat]) => {
  const rho = Math.tan(((90 + lat) / 2) * (Math.PI / 180));
  const tita = (lon - centro) * (Math.PI / 180);
  return [rho * Math.sin(tita), -rho * Math.cos(tita)]; // polo abajo, el norte hacia arriba
};

// Cuña del sector, con radio de sobra para el recorte
const cuna = [polar([0, -90]), polar([SECTOR.este, -40]), polar([SECTOR.oeste, -40])];
const tierraPolar = [...anillos(pais("ATA")), ...hielo.features.flatMap(anillos)]
  .map((a) => recortar(a.map(polar), cuna))
  .filter((a) => a.length >= 3);
const islasPolar = anillos(pais("SGS")).map((a) => a.map(polar));

// Límite del sector: el polo y el arco del paralelo 60° S; el <polygon> lo cierra solo,
// y así los dos meridianos quedan dibujados. (Abierto, para que Douglas-Peucker funcione.)
const arco = Array.from({ length: 25 }, (_, i) => polar([SECTOR.oeste + ((SECTOR.este - SECTOR.oeste) * i) / 24, SECTOR.limite]));
const limitePolar = [polar([0, -90]), ...arco];

const todo = [...tierraPolar.flat(), ...islasPolar.flat(), ...limitePolar];
const cajaPolar = caja(todo);
const margen = 8;
const anchoUtil = RECUADRO.ancho - margen * 2;
const altoUtil = RECUADRO.alto - margen * 2 - ALTO_ETIQUETA;
const k = Math.min(anchoUtil / (cajaPolar[2] - cajaPolar[0]), altoUtil / (cajaPolar[3] - cajaPolar[1]));
const dx = RECUADRO.x + margen + (anchoUtil - (cajaPolar[2] - cajaPolar[0]) * k) / 2;
const dy = RECUADRO.y + margen + (altoUtil - (cajaPolar[3] - cajaPolar[1]) * k) / 2;
const aRecuadro = ([x, y]) => [dx + (x - cajaPolar[0]) * k, dy + (y - cajaPolar[1]) * k];

// ---------- salida ----------

const datos = {
  malvinas: {
    d: aPath(malvinasPx, 0.25),
    etiqueta: [r1((cajaMalvinas[0] + cajaMalvinas[2]) / 2), r1(cajaMalvinas[3] + 13)],
  },
  antartida: {
    recuadro: RECUADRO,
    tierra: aPath(tierraPolar.map((a) => a.map(aRecuadro)), 0.3),
    islas: aPath(islasPolar.map((a) => a.map(aRecuadro)), 0.2),
    limite: simplificar(limitePolar.map(aRecuadro), 0.2).map(([x, y]) => `${r1(x)},${r1(y)}`).join(" "),
    etiqueta: [RECUADRO.x + RECUADRO.ancho / 2, RECUADRO.y + RECUADRO.alto - 7],
  },
};

const archivo = `// Generado por scripts/generarMapaAustral.mjs a partir de Natural Earth 1:50m (dominio público).
// No editar a mano: volver a correr el script.
// Coordenadas en el mismo viewBox que mapaPaths.js. Malvinas en Mercator, como el resto del mapa;
// la Antártida Argentina en un recuadro con proyección polar.
export const MAPA_AUSTRAL = ${JSON.stringify(datos, null, 2)};
`;
fs.writeFileSync(new URL("../src/data/mapaAustral.js", import.meta.url), archivo);
console.log(
  `mapaAustral.js: Malvinas ${datos.malvinas.d.length} car., Antártida ${datos.antartida.tierra.length} car., ` +
    `islas ${datos.antartida.islas.length} car. · CABA de control en ${control.map(r1)}`,
);
