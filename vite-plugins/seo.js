// SEO del sitio, todo generado en el build a partir de los JSON de provincias:
// - Etiquetas por página (título, descripción, canonical, Open Graph, JSON-LD).
//   Los buscadores y WhatsApp/redes leen el HTML tal cual llega, sin ejecutar JS,
//   así que cada provincia recibe su propio dist/provincia/<slug>.html.
// - Lo mismo para las páginas especiales (src/data/especiales/*.json → /<slug>).
// - robots.txt, sitemap.xml y llms.txt.
// Agregar una provincia no requiere tocar este archivo.
import fs from "node:fs";
import path from "node:path";
import { loadEnv } from "vite";

const SITIO = "Vueltita Matera";
const DESCRIPCION_SITIO =
  "Vueltita Matera: guía de turismo argentino. Elegí una provincia en el mapa y armá tu viaje con un asistente.";

const escapar = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

// JSON dentro de <script>: "<" escapado para que un texto no pueda cerrar la etiqueta
const jsonEnScript = (obj) => JSON.stringify(obj).replaceAll("<", "\\u003c");

function leerProvincias(raiz) {
  const dir = path.join(raiz, "src/data/provincias");
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

// Páginas especiales (Malvinas, Antártida): src/data/especiales/<slug>.json, ruta /<slug>
function leerEspeciales(raiz) {
  const dir = path.join(raiz, "src/data/especiales");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
}

// Las imágenes 1200×630 en JPG van en public/og/<slug>.jpg (WhatsApp no
// siempre muestra WebP). Si falta, se usa el hero de la provincia.
function imagenDe(pagina, raiz) {
  const og = `/og/${pagina.slug}.jpg`;
  return fs.existsSync(path.join(raiz, "public", og)) ? og : (pagina.hero ?? "/og/inicio.jpg");
}

// ---------- Datos de cada página ----------

function paginaInicio(abs) {
  return {
    titulo: `${SITIO} · Turismo argentino`,
    descripcion: DESCRIPCION_SITIO,
    imagen: "/og/inicio.jpg",
    ruta: "/",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITIO,
      description: DESCRIPCION_SITIO,
      inLanguage: "es-AR",
      ...(abs ? { url: abs("/") } : {}),
    },
  };
}

function paginaProvincia(p, raiz, abs) {
  const ruta = `/provincia/${p.slug}`;
  const imagen = imagenDe(p, raiz);
  // Schema.org: destino turístico con sus lugares, y la miga de pan Inicio › Provincia
  const destino = {
    "@type": "TouristDestination",
    name: p.nombre,
    description: p.lema,
    containedInPlace: { "@type": "Country", name: "Argentina" },
    includesAttractionOrService: p.lugares.map((l) => ({
      "@type": "TouristAttraction",
      name: l.nombre,
      description: l.descripcion,
    })),
    ...(abs ? { url: abs(ruta), image: abs(imagen) } : {}),
  };
  const grafo = [destino];
  if (abs) {
    grafo.push({
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Inicio", item: abs("/") },
        { "@type": "ListItem", position: 2, name: p.nombre, item: abs(ruta) },
      ],
    });
  }
  return {
    titulo: `${p.nombre} · ${SITIO}`,
    descripcion: p.lema,
    imagen,
    ruta,
    jsonLd: { "@context": "https://schema.org", "@graph": grafo },
  };
}

function paginaEspecial(e, raiz, abs) {
  const ruta = `/${e.slug}`;
  const imagen = imagenDe(e, raiz);
  const grafo = [
    {
      "@type": "WebPage",
      name: e.nombre,
      description: e.descripcion,
      inLanguage: "es-AR",
      about: { "@type": "Place", name: e.nombre, containedInPlace: { "@type": "Country", name: "Argentina" } },
      ...(abs ? { url: abs(ruta), image: abs(imagen) } : {}),
    },
  ];
  if (abs) {
    grafo.push({
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Inicio", item: abs("/") },
        { "@type": "ListItem", position: 2, name: e.nombre, item: abs(ruta) },
      ],
    });
  }
  return {
    titulo: `${e.nombre} · ${SITIO}`,
    descripcion: e.descripcion,
    imagen,
    ruta,
    jsonLd: { "@context": "https://schema.org", "@graph": grafo },
  };
}

// Política de privacidad y términos: src/data/legal.json
function leerLegal(raiz) {
  return JSON.parse(fs.readFileSync(path.join(raiz, "src/data/legal.json"), "utf8"));
}

function paginaLegal(p) {
  return { titulo: `${p.titulo} · ${SITIO}`, descripcion: p.descripcion, imagen: "/og/inicio.jpg", ruta: `/${p.slug}` };
}

function paginaCreditos() {
  return {
    titulo: `Créditos de imágenes · ${SITIO}`,
    descripcion:
      "Autores, licencias y fuentes de las fotos de Vueltita Matera, en su mayoría de Wikimedia Commons.",
    imagen: "/og/inicio.jpg",
    ruta: "/creditos",
  };
}

// ---------- HTML ----------

function etiquetas({ titulo, descripcion, imagen, ruta, jsonLd }, abs) {
  // canonical, og:url y og:image tienen que ser absolutas: sin SITIO_URL,
  // og:image queda relativa y el resto se omite
  const esJpg = imagen.endsWith(".jpg");
  return [
    ...(abs ? [`<link rel="canonical" href="${escapar(abs(ruta))}" />`] : []),
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${SITIO}" />`,
    `<meta property="og:locale" content="es_AR" />`,
    `<meta property="og:title" content="${escapar(titulo)}" />`,
    `<meta property="og:description" content="${escapar(descripcion)}" />`,
    `<meta property="og:image" content="${escapar(abs ? abs(imagen) : imagen)}" />`,
    ...(esJpg
      ? [
          `<meta property="og:image:type" content="image/jpeg" />`,
          `<meta property="og:image:width" content="1200" />`,
          `<meta property="og:image:height" content="630" />`,
        ]
      : []),
    `<meta property="og:image:alt" content="${escapar(titulo)}" />`,
    ...(abs ? [`<meta property="og:url" content="${escapar(abs(ruta))}" />`] : []),
    `<meta name="twitter:card" content="summary_large_image" />`,
    ...(jsonLd ? [`<script type="application/ld+json">${jsonEnScript(jsonLd)}</script>`] : []),
  ]
    .map((l) => `    ${l}`)
    .join("\n");
}

// Reemplaza <title>, la descripción y el bloque de etiquetas SEO
function conMeta(html, pagina, abs) {
  const bloque = `    <!-- seo -->\n${etiquetas(pagina, abs)}\n    <!-- /seo -->`;
  return html
    .replace(/\s*<!-- seo -->[\s\S]*?<!-- \/seo -->/, "")
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapar(pagina.titulo)}</title>`)
    .replace(
      /<meta name="description" content="[^"]*" \/>/,
      `<meta name="description" content="${escapar(pagina.descripcion)}" />`,
    )
    .replace(/\s*<\/head>/, `\n${bloque}\n  </head>`);
}

// ---------- robots.txt, sitemap.xml, llms.txt ----------

function robotsTxt(abs) {
  return [
    "User-agent: *",
    "Allow: /",
    "# El asistente: no hay nada que indexar y cada consulta cuesta",
    "Disallow: /api/",
    ...(abs ? ["", `Sitemap: ${abs("/sitemap.xml")}`] : []),
    "",
  ].join("\n");
}

function sitemapXml(rutas, abs) {
  const urls = rutas.map((r) => `  <url><loc>${escapar(abs(r))}</loc></url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}

// llms.txt (llmstxt.org): índice en Markdown para asistentes de IA
function llmsTxt(provincias, especiales, abs) {
  const url = (r) => (abs ? abs(r) : r);
  return `# ${SITIO}

> Guía de turismo de la Argentina en español rioplatense: historia del país, un mapa
> interactivo de las 24 jurisdicciones y una guía por provincia con lugares, comidas,
> cuándo ir, fiestas y cómo moverse.

Las guías no incluyen precios, horarios ni alojamientos: conviene confirmarlos en fuentes oficiales.

## Provincias

${provincias.map((p) => `- [${p.nombre}](${url(`/provincia/${p.slug}`)}): ${p.lema}`).join("\n")}

## Islas y Antártida

${especiales.map((e) => `- [${e.nombre}](${url(`/${e.slug}`)}): ${e.descripcion}`).join("\n")}

## Otros

- [Inicio](${url("/")}): historia de la Argentina, mapa de provincias y asistente de viaje.
- [Créditos de imágenes](${url("/creditos")}): autores y licencias de las fotos.
- [Política de privacidad](${url("/privacidad")}): qué datos se tratan; las conversaciones del asistente no se guardan.
- [Términos de uso](${url("/terminos")}): condiciones de uso del sitio y del asistente.
`;
}

// ---------- Plugin ----------

export function seo() {
  let raiz = process.cwd();
  let salida = "dist";
  let abs = null; // (ruta) => URL absoluta, solo si hay SITIO_URL

  return {
    name: "vm-seo",
    configResolved(config) {
      raiz = config.root;
      salida = path.resolve(config.root, config.build.outDir);
      const sitioUrl = (loadEnv(config.mode, config.root, "").SITIO_URL || "").replace(/\/+$/, "");
      abs = sitioUrl ? (ruta) => sitioUrl + ruta : null;
      if (config.command === "build" && !leerLegal(raiz).contacto) {
        config.logger.warn(
          "\n[vm-seo] Falta el contacto en src/data/legal.json: las páginas de privacidad y " +
            "términos lo muestran resaltado hasta que lo completes.\n",
        );
      }
      if (config.command === "build" && !sitioUrl) {
        config.logger.warn(
          "\n[vm-seo] Falta SITIO_URL (p. ej. https://vueltitamatera.com.ar): sin ella no hay " +
            "sitemap.xml ni canonical, y WhatsApp/redes no muestran la imagen al compartir.\n",
        );
      }
    },
    // index.html responde "/"; las rutas inexistentes las responde 404.html (ver writeBundle)
    transformIndexHtml(html) {
      return conMeta(html, paginaInicio(abs), abs);
    },
    writeBundle() {
      const base = fs.readFileSync(path.join(salida, "index.html"), "utf8");
      const escribir = (archivo, contenido) => {
        const destino = path.join(salida, archivo);
        fs.mkdirSync(path.dirname(destino), { recursive: true });
        fs.writeFileSync(destino, contenido);
      };

      // <ruta>.html: Vite preview y los hostings comunes sirven /provincia/<slug>
      // desde ahí sin redirigir a la versión con "/" final
      const provincias = leerProvincias(raiz);
      for (const p of provincias) {
        escribir(`provincia/${p.slug}.html`, conMeta(base, paginaProvincia(p, raiz, abs), abs));
      }
      const especiales = leerEspeciales(raiz);
      for (const e of especiales) {
        escribir(`${e.slug}.html`, conMeta(base, paginaEspecial(e, raiz, abs), abs));
      }
      escribir("creditos.html", conMeta(base, paginaCreditos(), abs));
      const legal = leerLegal(raiz);
      const legales = [legal.privacidad, legal.terminos];
      for (const p of legales) {
        escribir(`${p.slug}.html`, conMeta(base, paginaLegal(p), abs));
      }

      // 404.html: el hosting la sirve con status 404 en cualquier ruta sin archivo. Es la misma
      // SPA (React muestra NoEncontrada), sin canonical ni Open Graph y con noindex.
      escribir(
        "404.html",
        base
          .replace(/\s*<!-- seo -->[\s\S]*?<!-- \/seo -->/, "")
          .replace(/<title>[\s\S]*?<\/title>/, `<title>Página no encontrada · ${SITIO}</title>`)
          .replace(/\s*<\/head>/, `\n    <meta name="robots" content="noindex" />\n  </head>`),
      );

      escribir("robots.txt", robotsTxt(abs));
      escribir("llms.txt", llmsTxt(provincias, especiales, abs));
      if (abs) {
        const rutas = [
          "/",
          ...provincias.map((p) => `/provincia/${p.slug}`),
          ...especiales.map((e) => `/${e.slug}`),
          "/creditos",
          ...legales.map((p) => `/${p.slug}`),
        ];
        escribir("sitemap.xml", sitemapXml(rutas, abs));
      }
    },
  };
}
