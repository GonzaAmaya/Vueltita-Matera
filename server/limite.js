// Rate limiting en memoria para /api/chat: protege la API key de abusos y de gastos sorpresa.
// Misma lógica que server-py/limite.py.
//
// Vive en la memoria del proceso: sirve con un solo servidor siempre prendido (VPS, Render,
// Railway…). En serverless o con varias instancias cada una cuenta por separado; ahí hace falta
// un almacén compartido (Redis, KV) o el rate limiting del propio hosting.

const MINUTO = 60_000;
const DIA = 24 * 60 * MINUTO;

function entero(valor, porDefecto) {
  const n = Number.parseInt(valor ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : porDefecto;
}

const LIMITE_POR_MINUTO = entero(process.env.LIMITE_POR_MINUTO, 8);
const LIMITE_POR_DIA = entero(process.env.LIMITE_POR_DIA, 60);
const LIMITE_GLOBAL_DIA = entero(process.env.LIMITE_GLOBAL_DIA, 1500);
const CONFIAR_EN_PROXY = process.env.CONFIAR_EN_PROXY === "1";

// ip -> marcas de tiempo de sus consultas en las últimas 24 h
const consultas = new Map();
// El tope global se reinicia con el día de Argentina (UTC-3), no 24 h corridas
let global = { dia: "", cuenta: 0 };

function diaArgentina(ahora) {
  return new Date(ahora - 3 * 60 * MINUTO).toISOString().slice(0, 10);
}

// Detrás de un proxy (Nginx, Render, Cloudflare…) la IP real viene en X-Forwarded-For.
// Solo se le cree si CONFIAR_EN_PROXY=1: si no, cualquiera la falsifica y esquiva el límite.
// Se toma la última entrada, que es la que agregó nuestro proxy.
export function ipDelCliente(req) {
  if (CONFIAR_EN_PROXY) {
    const reenviada = req.headers["x-forwarded-for"];
    if (typeof reenviada === "string" && reenviada.trim()) {
      return reenviada.split(",").at(-1).trim();
    }
  }
  return req.socket.remoteAddress || "desconocida";
}

// Devuelve null si la consulta puede pasar (y la cuenta), o { mensaje, reintentarEn } en segundos.
export function verificarLimite(ip, ahora = Date.now()) {
  const hoy = diaArgentina(ahora);
  if (global.dia !== hoy) global = { dia: hoy, cuenta: 0 };
  if (global.cuenta >= LIMITE_GLOBAL_DIA) {
    return {
      mensaje: "Mateito tuvo mucha demanda hoy y se tomó un descanso. Probá de nuevo mañana.",
      reintentarEn: 3600,
    };
  }

  const marcas = (consultas.get(ip) || []).filter((t) => ahora - t < DIA);
  const ultimoMinuto = marcas.filter((t) => ahora - t < MINUTO);

  if (marcas.length >= LIMITE_POR_DIA) {
    consultas.set(ip, marcas);
    return {
      mensaje: "Llegaste al límite de consultas por hoy. Volvé mañana y seguimos armando el viaje.",
      reintentarEn: Math.ceil((marcas[0] + DIA - ahora) / 1000),
    };
  }
  if (ultimoMinuto.length >= LIMITE_POR_MINUTO) {
    consultas.set(ip, marcas);
    return {
      mensaje: "Vas muy rápido. Esperá un minuto y seguimos charlando.",
      reintentarEn: Math.ceil((ultimoMinuto[0] + MINUTO - ahora) / 1000),
    };
  }

  marcas.push(ahora);
  consultas.set(ip, marcas);
  global.cuenta++;
  return null;
}

// Limpieza periódica para que el mapa no crezca con IPs que ya no vuelven
setInterval(() => {
  const ahora = Date.now();
  for (const [ip, marcas] of consultas) {
    if (!marcas.length || ahora - marcas.at(-1) >= DIA) consultas.delete(ip);
  }
}, 10 * MINUTO).unref();
