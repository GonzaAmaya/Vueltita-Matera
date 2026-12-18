"""Rate limiting en memoria para /api/chat: protege la API key de abusos y de gastos sorpresa.
Misma lógica que server/limite.js.

Vive en la memoria del proceso: sirve con un solo proceso de uvicorn (sin --workers) en un
servidor siempre prendido. Con varios workers, varias instancias o serverless, cada uno cuenta
por separado; ahí hace falta un almacén compartido (Redis, KV) o el rate limiting del hosting.
"""

import os
import time
from datetime import datetime, timedelta, timezone

from fastapi import Request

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

ARGENTINA = timezone(timedelta(hours=-3))

# ip -> marcas de tiempo de sus consultas en las últimas 24 h
_consultas: dict[str, list[float]] = {}
# El tope global se reinicia con el día de Argentina, no 24 h corridas
_global = {"dia": "", "cuenta": 0}
_ultima_limpieza = time.time()


def ip_del_cliente(request: Request) -> str:
    """Detrás de un proxy la IP real viene en X-Forwarded-For. Solo se le cree si
    CONFIAR_EN_PROXY=1 (si no, cualquiera la falsifica). Se toma la última entrada,
    que es la que agregó nuestro proxy."""
    if CONFIAR_EN_PROXY:
        reenviada = request.headers.get("x-forwarded-for", "").strip()
        if reenviada:
            return reenviada.split(",")[-1].strip()
    return request.client.host if request.client else "desconocida"


def _limpiar(ahora: float) -> None:
    global _ultima_limpieza
    if ahora - _ultima_limpieza < LIMPIEZA_CADA:
        return
    _ultima_limpieza = ahora
    for ip in [ip for ip, marcas in _consultas.items() if not marcas or ahora - marcas[-1] >= DIA]:
        del _consultas[ip]


def verificar_limite(ip: str, ahora: float | None = None) -> dict | None:
    """None si la consulta puede pasar (y la cuenta); si no, {"mensaje", "reintentar_en"} en segundos."""
    ahora = time.time() if ahora is None else ahora
    _limpiar(ahora)

    hoy = datetime.fromtimestamp(ahora, ARGENTINA).date().isoformat()
    if _global["dia"] != hoy:
        _global.update(dia=hoy, cuenta=0)
    if _global["cuenta"] >= LIMITE_GLOBAL_DIA:
        return {
            "mensaje": "Mateito tuvo mucha demanda hoy y se tomó un descanso. Probá de nuevo mañana.",
            "reintentar_en": 3600,
        }

    marcas = [t for t in _consultas.get(ip, []) if ahora - t < DIA]
    ultimo_minuto = [t for t in marcas if ahora - t < MINUTO]

    if len(marcas) >= LIMITE_POR_DIA:
        _consultas[ip] = marcas
        return {
            "mensaje": "Llegaste al límite de consultas por hoy. Volvé mañana y seguimos armando el viaje.",
            "reintentar_en": int(marcas[0] + DIA - ahora) + 1,
        }
    if len(ultimo_minuto) >= LIMITE_POR_MINUTO:
        _consultas[ip] = marcas
        return {
            "mensaje": "Vas muy rápido. Esperá un minuto y seguimos charlando.",
            "reintentar_en": int(ultimo_minuto[0] + MINUTO - ahora) + 1,
        }

    marcas.append(ahora)
    _consultas[ip] = marcas
    _global["cuenta"] += 1
    return None
