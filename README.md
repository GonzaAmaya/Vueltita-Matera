# Vueltita Matera

Guía de turismo argentino: hero, breve historia del país, mapa SVG interactivo
que lleva a la página de cada provincia (más Malvinas y Antártida) y un asistente
de viaje con IA.

## Desarrollo

```bash
npm install
cp .env.example .env      # completá GEMINI_API_KEY (o ANTHROPIC_API_KEY, ver abajo)
npm run server:py         # asistente en http://localhost:8787
npm run dev               # sitio en http://localhost:5173 (en otra terminal)
```

Vite redirige `/api/*` al servidor del asistente, así la API key nunca llega al navegador.

### Asistente en Python + Gemini (el que se usa hoy)

La primera vez hay que crear el entorno virtual:

```bash
python -m venv server-py/.venv
server-py/.venv/Scripts/python -m pip install -r server-py/requirements.txt
```

Variables en `.env`: `GEMINI_API_KEY` y, opcional, `GEMINI_MODEL`
(default `gemini-3.5-flash-lite`). Este backend le pasa al modelo el JSON de la
provincia como contexto.

### Alternativa: asistente en Node + Claude

```bash
npm run server            # reemplaza a "npm run server:py", mismo puerto y mismo endpoint
```

Variables en `.env`: `ANTHROPIC_API_KEY` y, opcional, `PORT` (default 8787).
Si lo usás en producción, cambiá `proveedorIA` en `src/data/legal.json`.

## Build

```bash
npm run lint
SITIO_URL=https://dominio.com.ar npm run build   # o definí SITIO_URL en .env
```

El build genera en `dist/` un `.html` por página con su SEO (título, descripción,
Open Graph, JSON-LD), más `robots.txt`, `sitemap.xml` y `llms.txt`. Sin `SITIO_URL`
no hay sitemap ni canonical, y las imágenes no se ven al compartir el link.

## Estructura

```
src/
  pages/        Home (/), Provincia (/provincia/:slug), Malvinas, Antártida,
                Créditos, Legal (privacidad y términos) y la 404
  components/   Navbar, Hero, Historia, Mapa, Asistente, ProvinciaLanding, Footer…
  data/
    mapaPaths.js   paths SVG de las 24 jurisdicciones + su slug
    provincias/    un JSON por provincia (<slug>.json), las 24 jurisdicciones
    especiales/    contenido de las páginas de Malvinas y Antártida
    provincias.js  carga todos esos JSON
    creditos.json  autor y licencia de cada imagen (se muestra en /creditos)
    legal.json     textos de privacidad y términos
server-py/main.py  endpoint POST /api/chat (Python + Gemini), usa los JSON como contexto
server/index.js    endpoint POST /api/chat (Node + Claude)
vite-plugins/seo.js  SEO generado en el build
```

## Editar una provincia

Cada provincia es un archivo en `src/data/provincias/<slug>.json`, todos con el
mismo formato (el de `salta.json`):

- `datos`: 4 datos rápidos · `historia.hitos`: 5 · `lugares`: 5 · `sabores.items`: 5
- `cuando.epocas`: 3 · `mapa.rutas`: 3
- `eventos`: fiestas del año, ordenadas por `mes` (1–12); `fecha` es texto libre
  ("Febrero", "Semana Santa") porque muchas cambian de día cada año
- `estilo`: la identidad visual de la provincia
  - `silueta`: forma del borde del hero (`cordillera`, `sierras`, `llanura`, `agua` o `ciudad`)
  - `cielo`: color oscuro de fondo (hero sin foto y sección del asistente)
  - `acento`: franja de datos, fechas y detalles; tiene que contrastar con texto blanco
  - `paleta`: 5 colores de los estratos del hero, de arriba hacia abajo

Respetá esas cantidades: la grilla de lugares está diseñada para 5.
El `slug` tiene que coincidir con el de `mapaPaths.js`. El sitio y el asistente
toman los cambios solos, sin tocar código.

### Imágenes

Cada JSON indica sus rutas (`hero` y `lugares[].imagen`), por ejemplo
`public/provincias/mendoza/hero.webp`. Mientras no existan, el hero muestra un
degradé con los colores de `estilo` y cada lugar el color de `lugares[].color`.

Toda imagen de terceros necesita su entrada en `src/data/creditos.json`
(autor, licencia y fuente). No subas imágenes sin autor y licencia claros.
