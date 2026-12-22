"""Rate limiting para /api/chat: protege la API key de abusos y de gastos sorpresa.

Dos modos, con los mismos límites:
- Redis (Upstash, por su API REST): si están KV_REST_API_URL y KV_REST_API_TOKEN (o
  UPSTASH_REDIS_REST_URL/_TOKEN). Es el que corre en Vercel, donde cada instancia de la función
  tiene su propia memoria y hace falta un contador compartido.
- En memoria: sin esas variables (desarrollo local, un solo proceso de uvicorn). Misma lógica
  que server/limite.js. También es el respaldo si Redis no responde.

En Redis no se guarda la IP sino un hash, y las claves vencen solas (a lo sumo en un día).
"""

import hashlib
import logging
import os
import time
from datetime import datetime, timedelta, timezone

import httpx
from fastapi import Request

log = logging.getLogger("asistente")

MINUTO = 60
DIA = 24 * 60 * MINUTO
LIMPIEZA_CADA = 10 * MINUTO


def _entero(nombre: str, por_defecto: int) -> int:
    try:
        n = int(os.getenv(nombre, ""))
    except ValueError:
        return por_defecto
    return n if n > 0 else por_defecto


LIMITE_POR_MINUTO = _entero("LIMITE_POR_MINUTO", 8)
LIMITE_POR_DIA = _entero("LIMITE_POR_DIA", 60)
LIMITE_GLOBAL_DIA = _entero("LIMITE_GLOBAL_DIA", 1500)
CONFIAR_EN_PROXY = os.getenv("CONFIAR_EN_PROXY") == "1"
# Vercel define VERCEL=1 en sus funciones
EN_VERCEL = os.getenv("VERCEL") == "1"

REDIS_URL = (os.getenv("KV_REST_API_URL") or os.getenv("UPSTASH_REDIS_REST_URL") or "").rstrip("/")
REDIS_TOKEN = os.getenv("KV_REST_API_TOKEN") or os.getenv("UPSTASH_REDIS_REST_TOKEN") or ""

ARGENTINA = timezone(timedelta(hours=-3))

MENSAJE_GLOBAL = "Mateito tuvo mucha demanda hoy y se tomó un descanso. Probá de nuevo mañana."
MENSAJE_DIA = "Llegaste al límite de consultas por hoy. Volvé mañana y seguimos armando el viaje."
MENSAJE_MINUTO = "Vas muy rápido. Esperá un minuto y seguimos charlando."


def ip_del_cliente(request: Request) -> str:
    """En Vercel la IP real viene en X-Forwarded-For y Vercel la pisa, así que no se puede
    falsificar. Detrás de otro proxy solo se le cree si CONFIAR_EN_PROXY=1, y se toma la última
    entrada, que es la que agregó nuestro proxy."""
    reenviada = request.headers.get("x-forwarded-for", "").strip()
    if reenviada and EN_VERCEL:
        return reenviada.split(",")[0].strip()
    if reenviada and CONFIAR_EN_PROXY:
        return reenviada.split(",")[-1].strip()
    return request.client.host if request.client else "desconocida"


# --- Redis -----------------------------------------------------------------------------------

_http = httpx.AsyncClient(timeout=3) if REDIS_URL and REDIS_TOKEN else None


async def _pipeline(comandos: list[list]) -> list:
    respuesta = await _http.post(
        f"{REDIS_URL}/pipeline",
        headers={"Authorization": f"Bearer {REDIS_TOKEN}"},
        json=comandos,
    )
    respuesta.raise_for_status()
    resultados = respuesta.json()
    if any("error" in r for r in resultados):
        raise RuntimeError(f"Redis: {resultados}")
    return [r["result"] for r in resultados]


async def _verificar_redis(ip: str, ahora: float) -> dict | None:
    # Ventanas fijas: el minuto en curso y el día de Argentina. Más simple que la ventana
    # corrida de la versión en memoria y alcanza para frenar abusos.
    fecha = datetime.fromtimestamp(ahora, ARGENTINA)
    hoy = fecha.date().isoformat()
    minuto = int(ahora // MINUTO)
    id_ip = hashlib.sha256(ip.encode()).hexdigest()[:24]
    clave_global = f"vm:limite:global:{hoy}"
    clave_dia = f"vm:limite:dia:{hoy}:{id_ip}"
    clave_minuto = f"vm:limite:min:{minuto}:{id_ip}"

    hasta_manana = int((fecha.replace(hour=0, minute=0, second=0, microsecond=0) + timedelta(days=1)).timestamp() - ahora) + 1

    # Se cuenta primero y se mira el resultado: INCR es atómico, así una ráfaga de pedidos
    # simultáneos no pasa toda junta (leer y después sumar sí la dejaría pasar). Los intentos
    # rechazados cuentan para esa IP, no para el tope global.
    en_minuto, _, en_dia, _, en_global = await _pipeline([
        ["INCR", clave_minuto], ["EXPIRE", clave_minuto, MINUTO * 2],
        ["INCR", clave_dia], ["EXPIRE", clave_dia, DIA + 3600],
        ["GET", clave_global],
    ])
    if int(en_global or 0) >= LIMITE_GLOBAL_DIA:
        return {"mensaje": MENSAJE_GLOBAL, "reintentar_en": 3600}
    if en_dia > LIMITE_POR_DIA:
        return {"mensaje": MENSAJE_DIA, "reintentar_en": hasta_manana}
    if en_minuto > LIMITE_POR_MINUTO:
        return {"mensaje": MENSAJE_MINUTO, "reintentar_en": MINUTO - int(ahora % MINUTO)}

    en_global, _ = await _pipeline([["INCR", clave_global], ["EXPIRE", clave_global, DIA + 3600]])
    if en_global > LIMITE_GLOBAL_DIA:
        return {"mensaje": MENSAJE_GLOBAL, "reintentar_en": 3600}
    return None


# --- Memoria ---------------------------------------------------------------------------------

# ip -> marcas de tiempo de sus consultas en las últimas 24 h
_consultas: dict[str, list[float]] = {}
# El tope global se reinicia con el día de Argentina, no 24 h corridas
_global = {"dia": "", "cuenta": 0}
_ultima_limpieza = time.time()


def _limpiar(ahora: float) -> None:
    global _ultima_limpieza
    if ahora - _ultima_limpieza < LIMPIEZA_CADA:
        return
    _ultima_limpieza = ahora
    for ip in [ip for ip, marcas in _consultas.items() if not marcas or ahora - marcas[-1] >= DIA]:
        del _consultas[ip]


def _verificar_memoria(ip: str, ahora: float) -> dict | None:
    _limpiar(ahora)

    hoy = datetime.fromtimestamp(ahora, ARGENTINA).date().isoformat()
    if _global["dia"] != hoy:
        _global.update(dia=hoy, cuenta=0)
    if _global["cuenta"] >= LIMITE_GLOBAL_DIA:
        return {"mensaje": MENSAJE_GLOBAL, "reintentar_en": 3600}

    marcas = [t for t in _consultas.get(ip, []) if ahora - t < DIA]
    ultimo_minuto = [t for t in marcas if ahora - t < MINUTO]

    if len(marcas) >= LIMITE_POR_DIA:
        _consultas[ip] = marcas
        return {"mensaje": MENSAJE_DIA, "reintentar_en": int(marcas[0] + DIA - ahora) + 1}
    if len(ultimo_minuto) >= LIMITE_POR_MINUTO:
        _consultas[ip] = marcas
        return {"mensaje": MENSAJE_MINUTO, "reintentar_en": int(ultimo_minuto[0] + MINUTO - ahora) + 1}

    marcas.append(ahora)
    _consultas[ip] = marcas
    _global["cuenta"] += 1
    return None


async def verificar_limite(ip: str, ahora: float | None = None) -> dict | None:
    """None si la consulta puede pasar (y la cuenta); si no, {"mensaje", "reintentar_en"} en segundos."""
    ahora = time.time() if ahora is None else ahora
    if _http:
        try:
            return await _verificar_redis(ip, ahora)
        except Exception as e:  # noqa: BLE001 — si Redis falla, mejor un límite por instancia que ninguno
            log.error("Redis no respondió, uso el límite en memoria: %s", e)
    return _verificar_memoria(ip, ahora)
