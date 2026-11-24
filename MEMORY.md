# MEMORY.md — Vueltita Matera

Memoria del proyecto: decisiones tomadas, estado actual y pendientes.
Actualizala cuando se tome una decisión que no se deduce del código.
Última actualización: 2026-11-24.

## Estado actual

- Las 24 jurisdicciones tienen su JSON en `src/data/provincias/` con contenido completo
  (commit `d80016d`, 2026-11-15).
- Las landings de provincia tienen identidad visual propia vía `estilo`
  (silueta del hero, cielo, acento, paleta de estratos).
- **No hay imágenes de provincias todavía**: `public/provincias/` no existe; todo se ve con los
  degradés de respaldo. Solo existen `public/logo_*.webp` y `src/assets/img/hero.webp`.
- El backend activo en el `.env` local es el de **Python + Gemini** (`npm run server:py`);
  el de Node + Claude existe pero no tiene `ANTHROPIC_API_KEY` configurada.

## Decisiones

- **Contenido en JSON, no en componentes.** Una provincia = un archivo. Permite editar contenido
  sin tocar código y que el asistente (Python) use el mismo JSON como contexto.
- **Dos backends con el mismo contrato** (`POST /api/chat`, texto plano en streaming) para poder
  cambiar de proveedor de IA sin tocar el frontend.
- **Respuestas del asistente en texto plano** (sin markdown): el chat las muestra tal cual,
  sin renderizador de markdown.
- **El historial del chat vive en el navegador** (`store=False` en Gemini); los servidores son stateless.
- **Cantidades fijas en los JSON** (5 lugares, 5 hitos, etc.) porque las grillas están diseñadas para eso.
- **Provincia sin JSON** → página "Próximamente" con el asistente igual disponible (`Provincia.jsx`).
- **Navegación interna** (`#mapa`, `#historia`…) centra la sección con `irASeccion` en vez del salto nativo.
- **React Compiler** activado: evitar `useMemo`/`useCallback` manuales salvo necesidad concreta.
- Tipografías: Bricolage Grotesque (títulos, `--vm-display`) y Newsreader (texto, `--vm-texto`).

## Diferencias entre backends (a tener en cuenta)

- `server-py` inyecta la guía de la provincia (JSON sin imágenes ni colores) en las instrucciones;
  `server/index.js` solo menciona el nombre de la provincia.
- `server-py` tiene reglas anti-fuera-de-tema y anti-prompt-injection más estrictas en el system prompt.
- Node usa `claude-opus-5-5` con `effort: "low"` y fallback del lado del servidor ante rechazos.
- Gemini usa `GEMINI_MODEL` (default `gemini-3.5-flash-lite`), `thinking_level: "minimal"`, 2048 tokens máx.

## Pendientes / ideas conocidas

- Crear `.env.example` (el README lo menciona pero no está en el repo).
  Variables: `ANTHROPIC_API_KEY` o `GEMINI_API_KEY`, opcional `GEMINI_MODEL`, `PORT`.
- Cargar imágenes reales en `public/provincias/<slug>/` (hero + 5 lugares por provincia).
- Rate limiting real y despliegue del asistente detrás del mismo dominio (ver comentario en `server/index.js`).
- Igualar el contexto de provincia en el backend de Node si se vuelve a usar Claude.
- No hay tests ni CI.

## Historial breve

- `fb414c7` (2026-10-14) — primer commit: Vite + React, hero, navbar, historia, mapa y landing de
  provincia, con los componentes en `src/assets/components/` y los datos en un solo `provincias.js`.
- `2e9453d` — mejora web: reorganización de componentes, backends del asistente (Node y Python).
- `d80016d` — fondos de home y provincia; JSON completos de las 24 provincias con `estilo`.
