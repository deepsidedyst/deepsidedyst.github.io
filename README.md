# DEEPSIDEDYST — tienda web

Web estática: solo HTML, CSS y JavaScript. No hay que compilar nada ni instalar programas, y no cuesta dinero. Funciona en GitHub Pages.

Los pagos **no** pasan por la web. Cada botón **BUY NOW** abre directamente tu página de producto de Gumroad (o de la plataforma que elijas).

```
deepsidedyst-web/
├── index.html          Portada + catálogo
├── product.html        Plantilla de las fichas (los enlaces viejos product.html?id=... redirigen)
├── crossfire.html …    Una página por plugin, GENERADA: python tools/build_sitemap.py
├── legal.html          Licencias, privacidad y contacto
├── 404.html
├── data/
│   ├── products.js     ← EL CATÁLOGO: precios, enlaces de compra, textos
│   └── site.js         ← Instagram, email de contacto, dirección de la web
├── assets/
│   ├── css/style.css   Diseño (colores de la marca arriba del todo)
│   ├── js/app.js       Lo que pinta las tarjetas y las páginas
│   ├── img/            Logo, iconos e imágenes de producto (.webp)
│   ├── media/          Demos de audio (.mp3) y vídeo (.mp4)
│   └── fonts/          Chakra Petch (licencia libre OFL)
└── tools/build_sitemap.py   Crea sitemap.xml cuando tengas la dirección final
```

## Verla en tu ordenador

```powershell
python -m http.server 8790 --directory C:\Users\cex\Desktop\CLAUDE\deepsidedyst-web
```

Abre http://localhost:8790

## Poner un plugin a la venta (lo más habitual)

Abre `data/products.js` con el Bloc de notas y busca el plugin. Cambia estas 3 líneas:

```js
"status": "available",
"price": 9.99,
"buyUrl": "https://TUTIENDA.gumroad.com/l/crossfire",
```

- `status`
  - `"available"`: se puede comprar.
  - `"coming-soon"`: se ve, pero el botón dice COMING SOON.
  - `"hidden"`: no aparece en la web.
- `price`: un número. Usa punto para decimales: `7.99`. `null` = sin precio todavía.
- `currency`: `"USD"` (dólares) o `"EUR"`.
- `buyUrl`: el enlace completo de tu producto en Gumroad, empezando por `https://`.

El botón BUY NOW solo se activa si `status` es `"available"` **y** `buyUrl` empieza por `https://`. Así nunca sale un botón roto.

⚠️ Respeta comillas, comas y corchetes. Si después la web sale sin plugins, casi siempre falta o sobra una coma.

## Añadir un plugin nuevo

1. Copia las imágenes a `assets/img/products/`.
   - Una miniatura 4:3 para la tarjeta, por ejemplo 800×600.
   - Una portada grande, por ejemplo 1280 de ancho.
   - Mejor en `.webp`, aunque `.jpg` y `.png` también valen.
2. Si tiene demo, copia el `.mp3` o el `.mp4` a `assets/media/`.
3. En `data/products.js`, copia el bloque entero de un plugin, desde `{` hasta `}`. Pégalo detrás de otro, separado por una coma, y cambia los campos:

| Campo | Qué es |
|---|---|
| `id` | Nombre corto en minúsculas, sin espacios. Es la dirección: `este-id.html` (después de cambiar products.js ejecuta `python tools/build_sitemap.py`) |
| `name` | Nombre en MAYÚSCULAS |
| `category` | Tipo para los filtros (Synth, Instrument, Analyzer…). Si pones uno nuevo, aparece solo |
| `kind` | Texto pequeño encima del nombre |
| `accent` | Color del punto de la etiqueta |
| `tagline`, `summary` | Frase de la ficha y resumen de la tarjeta |
| `description` | Párrafos de la ficha |
| `features` | Lista de características |
| `formats`, `os`, `osNote` | Formatos, sistemas y una nota (por ejemplo, que no hay versión de Mac) |
| `thumb`, `image`, `gallery` | Miniatura, imagen grande y galería |
| `demo` | Audio: `{"type":"audio","tracks":[{"src":"…mp3","title":"…","tag":"…"}]}`. Vídeo: `{"type":"video","src":"…mp4","poster":"…webp"}`. Sin demo: `null` |

## Instagram, email y dirección de la web

Están en `data/site.js`:

- `instagram`: ya está puesto `https://www.instagram.com/deepsidedyst/`.
- `email`: vacío. Mientras esté vacío, «Contact» lleva a tu Instagram. Si pones un email, aparece en el pie de la web y en la página legal.
- `storeName`: el nombre de la plataforma que sale en la ficha (Gumroad).
- `siteUrl`: la dirección final de la web. Rellénala cuando la tengas. Después ejecuta `python tools/build_sitemap.py` para crear `sitemap.xml`, que ayuda a Google.

## Publicar gratis en GitHub Pages (cuando quieras)

1. Crea un repositorio público, por ejemplo `deepsidedyst-web`, y sube **el contenido** de esta carpeta.
2. Ve a *Settings → Pages → Build and deployment*, elige *Deploy from a branch*, rama `main` y carpeta `/ (root)`.
3. Al cabo de un minuto la web estará en `https://TUUSUARIO.github.io/deepsidedyst-web/`.

GitHub Pages es gratis y no gasta minutos de Actions: no hace falta ningún flujo automático.

## Textos legales

`legal.html` es un **borrador**. Revísalo antes de vender, sobre todo lo que dice que el comprador puede hacer con el audio creado con tus plugins y con los loops de ADSPRINT.
