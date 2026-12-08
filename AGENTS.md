# AGENTS.md — Vueltita Matera

Guía para agentes de IA (Claude Code, Codex, Cursor, etc.) que trabajan en este repo.
Leé también `MEMORY.md` (decisiones y contexto) y `README.md` (uso para humanos).

## Qué es

Sitio de turismo argentino en español rioplatense: home con hero, historia del país,
mapa SVG interactivo de las 24 jurisdicciones y un asistente de viaje con IA.
Cada provincia tiene su landing en `/provincia/:slug`, generada 100 % desde un JSON.

## Stack

- **Frontend**: React 19 + React Router 7 + Vite 8 (con React Compiler vía `@rolldown/plugin-babel`).
  JavaScript/JSX plano, **sin TypeScript**, CSS plano por componente (sin Tailwind ni CSS-in-JS).
- **Asistente** (dos backends intercambiables, mismo contrato, puerto 8787):
  - `server/index.js` — Node `http` puro + `@anthropic-ai/sdk` (Claude). Usa `ANTHROPIC_API_KEY`.
  - `server-py/main.py` — FastAPI + `google-genai` (Gemini, API de Interactions). Usa `GEMINI_API_KEY`.
    Es el que está configurado hoy en `.env`. Además inyecta el JSON de la provincia como contexto.
- **Lint**: oxlint (`.oxlintrc.json`). No hay tests ni formateador configurado.

## Comandos

```bash
npm install
npm run dev          # Vite en :5173, proxy /api -> :8787
npm run server       # asistente Node + Claude (o bien:)
npm run server:py    # asistente Python + Gemini (requiere server-py/.venv)
npm run lint         # oxlint
npm run build        # build a dist/
```

`server:py` usa rutas de Windows (`server-py\.venv\Scripts\python`); el entorno de desarrollo es Windows.

## Estructura

```
index.html                 fuentes (Bricolage Grotesque + Newsreader), meta, lang es-AR
src/main.jsx               rutas: "/" Home, "/provincia/:slug" Provincia, "*" Home
src/pages/                 Home.jsx, Provincia.jsx (+ CSS)
src/components/            Navbar, Hero, Historia, Mapa, Asistente, ProvinciaLanding, Footer (+ CSS)
src/data/mapaPaths.js      paths SVG (viewBox 0 0 800 1000) + id, nombre y slug de cada jurisdicción
src/data/provincias.js     carga todos los JSON con import.meta.glob (eager)
src/data/provincias/*.json una provincia por archivo, <slug>.json
src/hooks/                 useReveal (aparición al scroll), useCarruselInfinito
src/utils/irASeccion.js    scroll centrado a una sección, compensando el navbar
src/index.css              tokens globales (--vm-*), reset, utilidades (.vm-wrap, .vm-titulo, data-reveal)
public/                    logos; imágenes de provincias en public/provincias/<slug>/
server/, server-py/        backends del asistente
```

## Contrato de `/api/chat`

```
POST /api/chat
{ "messages": [{ "role": "user" | "assistant", "content": string }], "provincia"?: string }
```

- Respuesta OK: **texto plano en streaming** (`text/plain`), no SSE ni JSON.
- Error antes de empezar: JSON `{ "error": string }` con status 4xx/5xx (el mensaje se muestra al usuario).
- Error a mitad del stream: se agrega `\n\n<mensaje>` al texto.
- Límites: últimos 20 mensajes, 2000 caracteres por mensaje, debe empezar y terminar con `user`.

Si cambiás el contrato, cambialo en **los dos** servidores y en `src/components/Asistente.jsx`.

## Convenciones

- **Idioma**: todo en español — nombres de variables, funciones, clases CSS, comentarios, commits
  y textos de UI (`provincias`, `irASeccion`, `alHacerClick`, `.prov-hero`). Textos con voseo rioplatense.
- **CSS**: un `.css` por componente, importado desde el `.jsx`. Prefijos por bloque:
  `vm-` global, `prov-` landing de provincia, `asis-` asistente, `nav`, `home-`, `prox-`.
  Usá las variables de `src/index.css` (`--vm-crema`, `--vm-naranja`, `--vm-display`, …).
- **Accesibilidad / movimiento**: respetar siempre `prefers-reduced-motion` (los hooks ya lo hacen);
  mantener `aria-*`, `visually-hidden` y roles existentes.
- **Animación al scroll**: agregar `data-reveal` (y `style={{ "--d": n }}` para escalonar); `useReveal()` se llama en la página.
- Componentes como `function Nombre() {}` + `export default`. Sin librerías de UI nuevas sin consultar.
- Comentarios cortos que explican el *por qué*, en español.

## Datos de provincias (lo más tocado)

Toda provincia sigue exactamente el formato de `salta.json`. Cantidades fijas (el diseño depende de ellas):

| Campo | Cantidad |
|---|---|
| `datos` | 4 |
| `historia.hitos` | 5 |
| `lugares` | 5 |
| `sabores.items` | 5 |
| `cuando.epocas` | 3 |
| `mapa.rutas` | 3 |
| `eventos` | variable, ordenados por `mes` (1–12); `fecha` es texto libre |

- `slug` = nombre del archivo = slug en `mapaPaths.js`.
- `estilo.silueta` ∈ `cordillera | sierras | llanura | agua | ciudad`.
- `estilo.acento` debe contrastar con texto blanco; `estilo.paleta` son 5 colores (de arriba hacia abajo).
- Imágenes: rutas en `hero` y `lugares[].imagen` (`/provincias/<slug>/*.webp`). Si no existen,
  se usan degradés de `estilo` y `lugares[].color` — no es un bug.
- **Créditos**: toda imagen de terceros necesita su entrada en `src/data/creditos.json`
  (autor, licencia, fuente; se muestra en `/creditos`). Si cambiás o borrás una imagen, actualizá
  su crédito. No subas imágenes sin autor y licencia claros.
- No inventes precios, horarios ni alojamientos en los JSON (misma regla que el asistente).
- Agregar/editar una provincia **no requiere tocar código**; el sitio y `server-py` leen los JSON.

## Seguridad

- `.env` está en `.gitignore`: **nunca** lo leas en voz alta, lo commitees ni lo copies a otro archivo.
- Las API keys viven solo en los servidores; el frontend llama a `/api/*` vía proxy de Vite.
- Mantener las validaciones de entrada de ambos servidores (tamaño de body, roles, longitudes).

## Antes de terminar un cambio

1. `npm run lint` sin errores.
2. `npm run build` compila.
3. Si tocaste UI, probalo en `npm run dev` (home, una provincia con JSON y el asistente).
4. Si tocaste JSON de provincias, verificá las cantidades de la tabla de arriba.
