"""Función de Vercel para /api/chat: usa el mismo asistente que server-py (FastAPI + Gemini).

Vercel corre el `app` ASGI de este archivo. La lógica vive en server-py/ para que el desarrollo
local (npm run server:py) y producción sean el mismo código.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "server-py"))

from main import app  # noqa: E402,F401
