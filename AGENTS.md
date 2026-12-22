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
    Es el que está configurado hoy en `.env` y el que corre en producción: `api/chat.py` lo importa
    como función de Vercel (dependencias en `requirements.txt` de la raíz; `server-py/requirements.txt`
    las incluye y suma uvicorn). Además inyecta el JSON de la provincia (o de la página especial) como contexto.
  - `<Asistente provincia sugerencias? saludo?>`: las dos últimas props reemplazan las preguntas de
    ejemplo y la presentación (las usan Malvinas y Antártida).
- **Lint**: oxlint (`.oxlintrc.json`). No hay tests ni formateador configurado.

## Comandos

```bash
npm install
npm run dev          # Vite en :5173, proxy /api -> :8787
npm run server       # asistente Node + Claude (o bien:)
npm run server:py    # asistente Python + Gemini (requiere server-py/.venv)
npm run lint         # oxlint
npm run build        # build a dist/ (definí SITIO_URL para el SEO, ver abajo)
```

`server:py` usa rutas de Windows (`server-py\.venv\Scripts\python`); el entorno de desarrollo es Windows.

## Estructura

```
index.html                 fuentes (Bricolage Grotesque + Newsreader), meta, lang es-AR
src/main.jsx               monta <App />
src/App.jsx                rutas (cada página con React.lazy, se baja al visitarla): "/" Home, "/provincia/:slug" Provincia, "/malvinas", "/antartida", "/creditos",
                           "/privacidad" y "/terminos" (Legal), "*" NoEncontrada (404)
src/data/legal.json        textos de privacidad y términos ({contacto} y {proveedorIA} se reemplazan)
src/pages/                 Home.jsx, Provincia.jsx, Creditos.jsx, NoEncontrada.jsx (+ CSS)
src/components/            Navbar, Hero, Historia, Mapa, Asistente, ProvinciaLanding, Footer (+ CSS)
src/data/mapaPaths.js      paths SVG (viewBox 0 0 800 1000, Mercator) + id, nombre y slug de cada jurisdicción
src/data/mapaAustral.js    Malvinas + recuadro de la Antártida Argentina (generado, no editar a mano)
scripts/generarMapaAustral.mjs  genera mapaAustral.js desde Natural Earth (instrucciones adentro)
src/data/provincias.js     carga todos los JSON con import.meta.glob (eager)
src/data/provincias/*.json una provincia por archivo, <slug>.json
src/data/especiales/*.json  contenido de las páginas propias de Malvinas y Antártida (formato libre,
                           no siguen la tabla de provincias; las leen Malvinas.jsx/Antartida.jsx, el SEO
                           y server-py, que las pasa como contexto buscándolas por `nombre`)
src/hooks/                 useReveal (aparición al scroll), useCarruselInfinito
src/utils/irASeccion.js    scroll centrado a una sección, compensando el navbar
src/index.css              tokens globales (--vm-*), reset, utilidades (.vm-wrap, .vm-titulo, data-reveal)
public/                    logos; imágenes de provincias en public/provincias/<slug>/
recursos/                  originales que no se publican (p. ej. mateito.jpg, de donde salen los recortes)
public/og/<slug>.jpg       vistas previas al compartir (1200×630); inicio.jpg es la del home
vite-plugins/seo.js        SEO: meta/OG/JSON-LD por página, robots.txt, sitemap.xml, llms.txt
vercel.json                hosting en Vercel: cleanUrls (las rutas inexistentes caen en 404.html), caché de /assets,
                           y la función api/chat.py (incluye server-py/ y los JSON de src/data)
api/chat.py                /api/chat en Vercel: importa el app de server-py/main.py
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
- Límites: últimos 20 mensajes, 2000 caracteres por mensaje, debe empezar y terminar con `user`,
  cuerpo de hasta 100 KB (413 si se pasa).
- Rate limiting (`server/limite.js` y `server-py/limite.py`): por IP por minuto y por día,
  más un tope global diario. Si se pasa, 429 + `Retry-After` con el `{ "error" }` de siempre.
  En memoria por defecto (un solo proceso). `server-py` usa Upstash Redis si están
  `KV_REST_API_URL`/`KV_REST_API_TOKEN` (así corre en Vercel, ventanas fijas por minuto y por día
  de Argentina, con la IP hasheada); si Redis falla, vuelve a memoria.

Si cambiás el contrato, cambialo en **los dos** servidores y en `src/components/Asistente.jsx`.

## Convenciones

- **Idioma**: todo en español — nombres de variables, funciones, clases CSS, comentarios, commits
  y textos de UI (`provincias`, `irASeccion`, `alHacerClick`, `.prov-hero`). Textos con voseo rioplatense.
- **CSS**: un `.css` por componente, importado desde el `.jsx`. Prefijos por bloque:
  `vm-` global, `prov-` landing de provincia, `asis-` asistente, `nav`, `home-`, `prox-`.
  Usá las variables de `src/index.css` (`--vm-crema`, `--vm-naranja`, `--vm-display`, …).
  Texto color tierra sobre fondo claro: `--vm-tierra-texto` (`--vm-tierra` no llega al contraste AA).
- **Accesibilidad / movimiento**: respetar siempre `prefers-reduced-motion` (los hooks ya lo hacen);
  mantener `aria-*`, `visually-hidden` y roles existentes.
- **Animación al scroll**: agregar `data-reveal` (y `style={{ "--d": n }}` para escalonar); `useReveal()` se llama en la página
  (`useReveal(slug)` en Provincia, para que vuelva a buscar elementos al cambiar de provincia).
  Animaciones más elaboradas (hero, líneas que se dibujan, zoom de fotos) van en CSS dentro de
  `@media (prefers-reduced-motion: no-preference)`; sin movimiento, la página se ve completa.
- Páginas nuevas: agregarlas en `src/App.jsx` con `lazy(() => import(...))`, como las demás.
- Imágenes: hero ≤ 1920 px y < 350 KB, lugares ≤ 1200 px y < 200 KB (WebP calidad ~72; comando en la skill
  `imagenes-provincia`). Nada pesado en `public/` que no se use: todo lo que está ahí se publica.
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
- El `lema` es también la descripción al compartir el link (og:description): que se entienda solo.

## SEO y vistas previas al compartir

Los buscadores y WhatsApp/redes leen el HTML sin ejecutar JS, así que `vite-plugins/seo.js` lo
genera en el build a partir de los JSON (nada que tocar al agregar una provincia):

- `dist/provincia/<slug>.html` y `dist/creditos.html`: copias de `index.html` con título,
  descripción (`lema`), canonical, Open Graph y JSON-LD propios (`TouristDestination` con los 5
  `lugares` + miga de pan). El home lleva `WebSite`.
- `robots.txt` (bloquea `/api/`), `sitemap.xml` (home, provincias y créditos) y `llms.txt`.
- **`SITIO_URL`** (p. ej. `https://dominio.com.ar`, en `.env` o en el entorno del build):
  canonical, og:image y el sitemap necesitan URL absoluta. Sin ella el build avisa, no genera
  `sitemap.xml` y las imágenes no se ven al compartir.
- La imagen al compartir es `public/og/<slug>.jpg` (1200×630); si falta, se usa el `hero`.
  Se genera con el comando de la skill `imagenes-provincia`.
- La 404 (`NoEncontrada`) agrega `noindex` y saca el canonical del inicio mientras está abierta.
- El hosting tiene que servir `/provincia/<slug>` desde `provincia/<slug>.html` y `/creditos`,
  `/malvinas`, `/antartida`, `/privacidad` y `/terminos` desde su `.html` (Netlify, Cloudflare Pages y GitHub Pages lo hacen solos; en Vercel,
  `cleanUrls: true`). El build genera `404.html` (la misma SPA con `noindex`): el hosting la sirve
  con status 404 en cualquier otra ruta, y React muestra `NoEncontrada`. Toda ruta válida tiene que
  tener su `.html` (una provincia sin JSON daría 404 en el servidor).
- Verificación: `vite preview` + Lighthouse; hoy da SEO 100 en home, provincia y créditos.

## Seguridad

- **Privacidad**: `/privacidad` describe lo que el sitio hace hoy (sin cookies propias ni analítica,
  conversaciones sin guardar, `store=False` en Gemini). Si cambiás algo de eso, actualizá
  `src/data/legal.json` y su fecha `actualizado`. El aviso debajo del chat no se saca.
- `.env` está en `.gitignore`: **nunca** lo leas en voz alta, lo commitees ni lo copies a otro archivo.
- Las API keys viven solo en los servidores; el frontend llama a `/api/*` vía proxy de Vite.
- Mantener las validaciones de entrada de ambos servidores (tamaño de body, roles, longitudes)
  y el rate limiting. Los límites se configuran por `.env` (ver `.env.example`).

## Antes de terminar un cambio

1. `npm run lint` sin errores.
2. `npm run build` compila.
3. Si tocaste UI, probalo en `npm run dev` (home, una provincia con JSON y el asistente).
4. Si tocaste JSON de provincias, verificá las cantidades de la tabla de arriba.
