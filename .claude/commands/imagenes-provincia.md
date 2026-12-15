---
description: Descarga las imágenes de una provincia (hero + lugares) y las guarda en .webp en public/provincias/<slug>/
argument-hint: <provincia o slug, ej. "salta" o "Entre Ríos">
---

# Descargar imágenes .webp de una provincia

Provincia pedida: **$ARGUMENTS**

Si `$ARGUMENTS` está vacío, preguntá qué provincia antes de hacer nada.

## 1. Identificar la provincia y las imágenes que faltan

1. Normalizá el argumento a slug (minúsculas, sin tildes, espacios → `-`; ej. "Entre Ríos" → `entre-rios`,
   "CABA" → `ciudad-de-buenos-aires`). Verificá que exista `src/data/provincias/<slug>.json`;
   si no existe, listá los slugs disponibles y frená.
2. Leé el JSON y armá la lista de imágenes a conseguir:
   - `hero` → imagen panorámica e icónica de la provincia.
   - cada `lugares[].imagen` → una foto del lugar, usando `nombre`, `zona` y `descripcion` para saber qué buscar.
3. Las rutas del JSON (`/provincias/<slug>/archivo.webp`) son la fuente de verdad: guardá cada archivo
   en `public/provincias/<slug>/` con **exactamente** ese nombre (respetando mayúsculas).
   Si algún `imagen` falta en el JSON, proponé el nombre `<nombre-del-lugar-en-slug>.webp`
   y agregalo al JSON (solo ese campo, sin tocar nada más).
4. Revisá qué archivos ya existen en `public/provincias/<slug>/` y **no los pises** salvo que el usuario lo pida.
   Mostrá la lista de pendientes antes de empezar.

## 2. Buscar las imágenes

Fuente preferida: **Wikimedia Commons** (licencias libres, URLs directas estables). Alternativas si no encuentras buenas fotos: Unsplash o Pexels.
Evitá imágenes con marca de agua, collages, mapas, textos superpuestos o fotos de baja resolución.

Podés usar el **MCP de Chrome DevTools** (`mcp__chrome-devtools__*`) para esto:

- `new_page` / `navigate_page` para abrir la búsqueda (ej. `https://commons.wikimedia.org/w/index.php?search=<lugar>+<provincia>&title=Special:MediaSearch&type=image`).
- `take_snapshot` o `take_screenshot` para ver los resultados y elegir la mejor foto.
- `evaluate_script` para extraer la URL del archivo original (en Commons, el link "Original file" /
  `.fullImageLink a`) y sus dimensiones.
- Cerrá las páginas que abriste al terminar (`close_page`).

Si el MCP no está disponible, usá búsqueda web / la API de Commons
(`https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=<texto>&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1920&format=json`).

Criterios:

- `hero`: horizontal, mínimo ~1600 px de ancho, paisaje representativo.
- `lugares`: horizontal o casi, mínimo ~1000 px de ancho, que muestre claramente el lugar.
- Que la foto corresponda realmente al lugar (no inventes ni uses una de otra provincia).

## 3. Descargar y convertir a .webp

Descargá los originales a una carpeta temporal vacía del scratchpad (no al repo):

```bash
curl -L -A "VueltitaMatera-img/1.0" -o "<tmp>/<nombre>.<ext>" "<url>"
```

Convertí y redimensioná con `sharp-cli` (no hay cwebp/ImageMagick en esta máquina):

```bash
# hero: 1920 px de ancho
npx -y sharp-cli -i "<tmp>/hero.jpg" -o "public/provincias/<slug>/hero.webp" -f webp -q 78 resize 1920
# lugares: 1200 px de ancho
npx -y sharp-cli -i "<tmp>/<lugar>.jpg" -o "public/provincias/<slug>/<lugar>.webp" -f webp -q 78 resize 1200
```

(No agrandes imágenes más chicas que el ancho objetivo: en ese caso omití `resize`.)
Objetivo de peso: hero < 350 KB, lugares < 200 KB; si se pasa, bajá la calidad a 70.

Si cambió el hero, regenerá también la vista previa para compartir (Open Graph, 1200×630 en JPG:
WhatsApp no siempre muestra WebP). Sin ella el build usa el hero, que se ve peor:

```bash
npx -y sharp-cli -i "public/provincias/<slug>/hero.webp" -o "public/og/<slug>.jpg" -f jpeg -q 72 --mozjpeg resize 1200 630 --fit cover
```

Miralá: si el recorte centrado corta lo importante, probá `--position north|south|east|west`.

## 4. Verificar y reportar

1. Confirmá que cada archivo del JSON exista en `public/provincias/<slug>/` y pese > 0.
2. **Registrá el crédito** de cada imagen nueva en `src/data/creditos.json`, dentro de `imagenes`,
   con la ruta del JSON como clave (si reemplazás una imagen, reemplazá también su crédito;
   si borrás una, borrá su entrada). Formato:
   ```json
   "/provincias/<slug>/<archivo>.webp": {
     "titulo": "File:Nombre en Commons.jpg",
     "autor": "Nombre del autor (sin HTML)",
     "licencia": "CC BY-SA 4.0",
     "licenciaUrl": "https://creativecommons.org/licenses/by-sa/4.0",
     "fuente": "https://commons.wikimedia.org/wiki/File:...",
     "cambios": "Recortada"
   }
   ```
   `cambios` va solo si hiciste algo más que redimensionar y convertir a WebP (eso ya lo aclara
   la página `/creditos`). Para Unsplash/Pexels: `licencia` = "Licencia Unsplash" / "Licencia Pexels".
   No uses imágenes sin autor ni licencia claros.
3. Borrá los temporales.
4. Reportá una tabla: archivo · lugar · fuente (URL de la página, no solo del archivo) · autor/licencia · tamaño final.
5. Si alguna imagen no se consiguió con buena calidad, decilo en vez de poner una cualquiera.
6. Sugerí revisar en `npm run dev` → `/provincia/<slug>` y `/creditos#<slug>`. No hagas commit salvo que te lo pidan.

## 5. Cambiar sitio turístico

1. En caso de no encontrar una buena imagen para el lugar solicitado, cambiar ese lugar turístico por otro con su respectiva descripción e imagen.
2. Los lugares turísticos tienen que ser de la misma provincia, claramente
