import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PROVINCIAS_MAPA } from "../data/mapaPaths.js";
import { MAPA_AUSTRAL } from "../data/mapaAustral.js";
import malvinasDatos from "../data/especiales/malvinas.json";
import antartidaDatos from "../data/especiales/antartida.json";
import { provincias } from "../data/provincias.js";
import "./Mapa.css";

const ORDENADAS = [...PROVINCIAS_MAPA].sort((a, b) =>
  a.nombre.localeCompare(b.nombre, "es"),
);

// CABA mide ~5×6 unidades en el mapa: imposible de clickear.
// Se le suma un aro sobre su ubicación real y un recuadro ampliado sobre el
// Río de la Plata, todo dentro del mismo <a> para que se resalten juntos.
const ID_CABA = "ARC";
const CABA_CENTRO = [607.25, 348.8];
const RECUADRO = { x: 652, y: 282, ancho: 56, alto: 64 };
const ESCALA = 6;

function AmpliacionCaba({ d }) {
  const cx = RECUADRO.x + RECUADRO.ancho / 2;
  return (
    <g className="mapa-extra">
      {/* El aro también agranda la zona clickeable sobre la ubicación real */}
      <circle className="mapa-caba-aro" cx={CABA_CENTRO[0]} cy={CABA_CENTRO[1]} r="7" />
      <line
        className="mapa-caba-linea"
        x1={CABA_CENTRO[0] + 7}
        y1={CABA_CENTRO[1] - 2}
        x2={RECUADRO.x}
        y2={RECUADRO.y + RECUADRO.alto - 14}
      />
      <rect
        className="mapa-recuadro"
        x={RECUADRO.x}
        y={RECUADRO.y}
        width={RECUADRO.ancho}
        height={RECUADRO.alto}
        rx="8"
      />
      <g
        transform={`translate(${cx} ${RECUADRO.y + 25}) scale(${ESCALA}) translate(${-CABA_CENTRO[0]} ${-CABA_CENTRO[1]})`}
      >
        <path d={d} vectorEffect="non-scaling-stroke" />
      </g>
      <text className="mapa-etiqueta" x={cx} y={RECUADRO.y + RECUADRO.alto - 7} textAnchor="middle">
        CABA
      </text>
    </g>
  );
}

// Malvinas y la Antártida tienen páginas propias (no siguen la plantilla de provincia):
// van como enlaces aparte en el mapa, con su texto en la tarjeta.
// La geometría sale de scripts/generarMapaAustral.mjs.
const ESPECIALES = [
  {
    slug: malvinasDatos.slug,
    nombre: malvinasDatos.nombre,
    lema: malvinasDatos.bajada,
    estado: "Historia y memoria",
    delay: 650,
  },
  {
    slug: antartidaDatos.slug,
    nombre: antartidaDatos.nombre,
    lema: antartidaDatos.bajada,
    estado: "Sector antártico",
    delay: 700,
  },
];

function ContenidoMalvinas() {
  const { malvinas } = MAPA_AUSTRAL;
  return (
    <g className="mapa-extra">
      <path d={malvinas.d}>
        <title>Islas Malvinas</title>
      </path>
      <text className="mapa-etiqueta mapa-etiqueta-chica" x={malvinas.etiqueta[0]} y={malvinas.etiqueta[1]} textAnchor="middle">
        Islas Malvinas
      </text>
    </g>
  );
}

function ContenidoAntartida() {
  const { antartida } = MAPA_AUSTRAL;
  const r = antartida.recuadro;
  return (
    <g className="mapa-extra">
      <rect className="mapa-recuadro" x={r.x} y={r.y} width={r.ancho} height={r.alto} rx="8" />
      {/* Límite del sector: meridianos 25° O y 74° O hasta el paralelo 60° S */}
      <polygon className="mapa-sector" points={antartida.limite} />
      {/* Sin borde: tierra y barreras de hielo se superponen y se vería la costura */}
      <path className="mapa-sin-borde" d={antartida.tierra}>
        <title>Antártida Argentina</title>
      </path>
      <path className="mapa-sin-borde" d={antartida.islas}>
        <title>Islas Georgias del Sur y Sandwich del Sur</title>
      </path>
      <text className="mapa-etiqueta" x={antartida.etiqueta[0]} y={antartida.etiqueta[1]} textAnchor="middle">
        Antártida Argentina
      </text>
    </g>
  );
}

const CONTENIDO_ESPECIAL = { malvinas: ContenidoMalvinas, antartida: ContenidoAntartida };

function Mapa() {
  const navigate = useNavigate();
  const [activa, setActiva] = useState(null);

  const ir = (slug) => navigate(`/provincia/${slug}`);
  const especial = ESPECIALES.find((e) => e.slug === activa);
  const seleccionada = especial ?? PROVINCIAS_MAPA.find((p) => p.slug === activa);
  const tieneGuia = Boolean(especial) || (seleccionada && Boolean(provincias[seleccionada.slug]));
  const lema = especial ? especial.lema : seleccionada && provincias[seleccionada.slug]?.lema;

  return (
    <section id="mapa" className="mapa-seccion">
      <div className="vm-wrap mapa-grilla">
        <div className="mapa-contenedor" data-reveal>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="284 36 432 928"
            className="mapa-svg"
            role="group"
            aria-label="Mapa de la Argentina por provincias"
            onMouseLeave={() => setActiva(null)}
          >
            {PROVINCIAS_MAPA.map((p) => (
              <a
                key={p.id}
                // Las provincias "caen" de norte a sur al aparecer el mapa
                style={{ "--delay": `${Math.round(((p.label[1] - 60) / 870) * 700)}ms` }}
                href={`/provincia/${p.slug}`}
                aria-label={p.nombre}
                className={`mapa-prov ${activa === p.slug ? "activa" : ""}`}
                onClick={(e) => {
                  e.preventDefault();
                  ir(p.slug);
                }}
                onMouseEnter={() => setActiva(p.slug)}
                onFocus={() => setActiva(p.slug)}
              >
                <path d={p.d}>
                  <title>{p.nombre}</title>
                </path>
                {p.id === ID_CABA && <AmpliacionCaba d={p.d} />}
              </a>
            ))}
            {ESPECIALES.map((e) => {
              const Contenido = CONTENIDO_ESPECIAL[e.slug];
              return (
                <a
                  key={e.slug}
                  style={{ "--delay": `${e.delay}ms` }}
                  href={`/${e.slug}`}
                  aria-label={e.nombre}
                  className={`mapa-prov ${activa === e.slug ? "activa" : ""}`}
                  onClick={(ev) => {
                    ev.preventDefault();
                    navigate(`/${e.slug}`);
                  }}
                  onMouseEnter={() => setActiva(e.slug)}
                  onFocus={() => setActiva(e.slug)}
                >
                  <Contenido />
                </a>
              );
            })}
          </svg>
        </div>

        <div className="tarjeta-mapa" aria-live="polite" data-reveal style={{ "--d": 2 }}>
          <span className="vm-eyebrow">Mapa interactivo</span>
          <div key={activa ?? "inicio"} className="tarjeta-cambio">
          {seleccionada ? (
            <>
              <h2 className="tarjeta-titulo">{seleccionada.nombre}</h2>
              <p>
                {tieneGuia
                  ? lema
                  : "La guía completa está en camino. Entrá igual y planeá el viaje con el asistente."}
              </p>
              <span className={`tarjeta-estado ${tieneGuia ? "ok" : ""}`}>
                {especial ? especial.estado : tieneGuia ? "Guía disponible" : "Próximamente"}
              </span>
            </>
          ) : (
            <>
              <h2 className="tarjeta-titulo">Elegí tu próximo destino</h2>
              <p>
                Pasá por encima o tocá una provincia para explorar su historia,
                su cocina, cuándo ir y qué no te podés perder.
              </p>
            </>
          )}
          </div>

          <label className="mapa-select">
            <span>O elegila de la lista</span>
            <select
              value=""
              onChange={(e) => e.target.value && ir(e.target.value)}
            >
              <option value="">Seleccioná una provincia…</option>
              {ORDENADAS.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
    </section>
  );
}

export default Mapa;
