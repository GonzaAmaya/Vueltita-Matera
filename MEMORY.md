# MEMORY.md — Vueltita Matera

Memoria del proyecto: decisiones tomadas, estado actual y pendientes.
Actualizala cuando se tome una decisión que no se deduce del código.
Última actualización: 2026-12-18.

## Estado actual

- Las 24 jurisdicciones tienen su JSON en `src/data/provincias/` con contenido completo
  (commit `d80016d`, 2026-11-15).
- Las landings de provincia tienen identidad visual propia vía `estilo`
  (silueta del hero, cielo, acento, paleta de estratos).
- Las 24 provincias tienen imágenes en `public/provincias/<slug>/` (hero + lugares), con sus
  créditos en `src/data/creditos.json` (faltan 7, ver Pendientes).
- **El sitio todavía no está publicado.** Ver "Checklist de publicación" más abajo.
- El backend activo en el `.env` local es el de **Python + Gemini** (`npm run server:py`);
  el de Node + Claude existe pero no tiene `ANTHROPIC_API_KEY` configurada.

## Decisiones

- **Malvinas y Antártida tienen páginas propias** (`/malvinas`, `/antartida`), con diseño distinto
  al de las provincias: Malvinas es editorial e histórica (enfoque argentino, reclamo pacífico);
  Antártida muestra el sector, las 6 bases y cómo se viaja desde Ushuaia. En el mapa del home son
  enlaces aparte de Tierra del Fuego. Contenido en `src/data/especiales/`.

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
- **SEO generado en el build** (`vite-plugins/seo.js`), no con SSR ni librerías: un `.html` por
  provincia con sus etiquetas, más robots/sitemap/llms.txt. Mantiene el sitio como estático puro.
- **Páginas con `React.lazy`** (`src/App.jsx`): el JS inicial bajó de 522 KB a 232 KB y quien entra por
  una provincia no baja el home ni el mapa. Sin fallback visible en `Suspense` (chunks chicos).
- **Rate limiting en memoria, sin dependencias** (`limite.js` / `limite.py`): 8 consultas/min y
  60/día por IP, tope global de 1500/día (día de Argentina), configurables por `.env`. Se cuenta
  después de validar, así los pedidos inválidos no gastan cupo. Implica desplegar el asistente
  como **un solo proceso siempre prendido** (uvicorn sin `--workers`). En producción (Vercel,
  serverless) `server-py/limite.py` usa **Upstash Redis** por su API REST (con `httpx`, sin cliente
  de Redis); la IP se guarda hasheada y las claves vencen en un día.
- **Asistente en Vercel como función Python** (`api/chat.py`), no en Render/Railway: con un proxy
  externo el límite por IP vería la IP de Vercel, y el plan gratis de Render se duerme.
- **Imágenes para compartir en JPG** (`public/og/`), no WebP: WhatsApp no siempre muestra WebP.
  Se generan con `npx sharp-cli` y se commitean (instalar `sharp` como dependencia quedó descartado).
- **URLs inexistentes → página 404** (`NoEncontrada`), no el home.
- **Mapa bicontinental**: Malvinas (en la misma Mercator del mapa) y la Antártida Argentina (recuadro
  en proyección polar, sector 25° O–74° O, con Georgias y Sandwich del Sur) son parte del `<a>` de
  Tierra del Fuego: la provincia es "Tierra del Fuego, Antártida e Islas del Atlántico Sur".
  Geometría de Natural Earth (dominio público) vía `scripts/generarMapaAustral.mjs`.

## Diferencias entre backends (a tener en cuenta)

- `server-py` inyecta la guía de la provincia (JSON sin imágenes ni colores) en las instrucciones;
  `server/index.js` solo menciona el nombre de la provincia.
- `server-py` tiene reglas anti-fuera-de-tema y anti-prompt-injection más estrictas en el system prompt.
- Node usa `claude-opus-5-5` con `effort: "low"` y fallback del lado del servidor ante rechazos.
- Gemini usa `GEMINI_MODEL` (default `gemini-3.5-flash-lite`), `thinking_level: "minimal"`, 2048 tokens máx.

## Checklist de publicación

Cosas que solo se pueden hacer (o verificar) con el sitio en un dominio real.

**Antes de publicar**

- [x] Hosting: Vercel. Dominio: `vueltitamatera.com.ar` (`www` redirige con 308).
- [x] Definir `SITIO_URL=https://<dominio>` en el entorno del build (cargada en Vercel). Sin eso no hay `sitemap.xml`
      ni canonical, y la imagen no aparece al compartir (el build lo avisa).
- [x] Configurar el hosting (`vercel.json`): `/provincia/<slug>` → `provincia/<slug>.html`; `/creditos`,
      `/malvinas`, `/antartida`, `/privacidad` y `/terminos` → su `.html`; todo lo demás → `index.html` (SPA). Netlify, Cloudflare Pages y GitHub Pages
      lo hacen solos; en Vercel, `cleanUrls: true` + rewrite a `/` (no a `/index.html`: con cleanUrls redirige).
- [x] Asistente en Vercel (`api/chat.py`) con `GEMINI_API_KEY` y Upstash Redis conectados
      (Production y Preview). Probado en producción el 2026-12-22.
- [ ] Ponerle un tope de gasto mensual a la API key en la consola del proveedor (Google AI Studio
      o Anthropic): es la última red si algo falla.
- [ ] **Correo de contacto** para las páginas legales: completar `"contacto"` en
      `src/data/legal.json`. Queda público, así que usar uno del sitio (ideal
      `contacto@<dominio>` con reenvío, o una casilla gratuita aparte), no uno personal.
      Mientras falte, las páginas muestran un recuadro amarillo y el build avisa.
- [ ] Páginas legales (`/privacidad`, `/terminos`): revisar `proveedorIA` si se usa el backend
      de Claude, y que las lea alguien con criterio legal. Si se suma analítica, cookies o se
      guardan conversaciones, actualizar la política y la fecha `actualizado`.
- [ ] Opcional: que el hosting devuelva un 404 real para rutas inexistentes. Hoy la 404 es solo
      visual (status 200 + `noindex`).

**Después de publicar**

- [ ] Probar las vistas previas: mandar el link del home y de una provincia por WhatsApp, y pasarlos
      por el Sharing Debugger de Facebook (también fuerza a refrescar la caché de la vista previa).
- [ ] Google Search Console: verificar el dominio y enviar `https://<dominio>/sitemap.xml`.
- [ ] Probar una provincia en la Prueba de resultados enriquecidos de Google (JSON-LD
      `TouristDestination` + `BreadcrumbList`).
- [ ] Abrir `/robots.txt`, `/sitemap.xml` y `/llms.txt` en el dominio y confirmar que no
      devuelven el HTML del home.
- [ ] Correr Lighthouse sobre la URL real, con Performance incluido (en local da SEO 100,
      Accesibilidad 100, Buenas prácticas 100; Performance no se midió).

**Mantenimiento**

- Si cambia el hero de una provincia, regenerar `public/og/<slug>.jpg` (comando en la skill
  `imagenes-provincia`). Si se cambia el hero del home, recortar a mano `public/og/inicio.jpg`
  para que no quede el panel claro de la izquierda.

## Pendientes / ideas conocidas

- Correo de contacto para `/privacidad` y `/terminos` (ver checklist de publicación).
- 7 imágenes sin crédito en `creditos.json` (5 lugares de Córdoba, `corrientes/esteros-del-ibera`,
  `santiago-del-estero/hero`); se subieron a mano sin fuente. `cordoba/valle-calamuchita` tiene marca
  de agua de Dreamstime (stock pago) y `valle-punilla` parece del mismo origen: hay que reemplazarlas.
- Despliegue del asistente detrás del mismo dominio (ver checklist de publicación).
- Igualar el contexto de provincia en el backend de Node si se vuelve a usar Claude.
- No hay tests ni CI.

## Historial breve

- `fb414c7` (2026-10-14) — primer commit: Vite + React, hero, navbar, historia, mapa y landing de
  provincia, con los componentes en `src/assets/components/` y los datos en un solo `provincias.js`.
- `2e9453d` — mejora web: reorganización de componentes, backends del asistente (Node y Python).
- `d80016d` — fondos de home y provincia; JSON completos de las 24 provincias con `estilo`.
