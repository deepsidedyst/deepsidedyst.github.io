"""Genera las páginas de producto, sitemap.xml y robots.txt a partir de data/site.js y data/products.js.

Uso:  python tools/build_sitemap.py      (ejecútalo cada vez que cambies data/products.js)

Hace esto:
- Crea una página estática por plugin (crossfire.html, dsoulsmeter.html, ...) a partir de product.html,
  con su título, descripción, canonical, Open Graph y datos de producto ya dentro del HTML (para Google).
- Pone en index.html enlaces estáticos a cada plugin (entre <!--products--> y <!--/products-->).
- Pone direcciones absolutas en canonical y og:image de index.html y legal.html.
- Escribe sitemap.xml y robots.txt.
"""
import html
import json
import pathlib
import re
import sys
from datetime import date

ROOT = pathlib.Path(__file__).resolve().parent.parent


def load(name):
    txt = (ROOT / "data" / name).read_text(encoding="utf-8")
    body = txt[txt.index("=") + 1:].strip().rstrip(";")
    return json.loads(body)


def e(s):
    return html.escape(str(s or ""), quote=True)


site = load("site.js")
products = [p for p in load("products.js") if p.get("status") != "hidden"]
base = (site.get("siteUrl") or "").rstrip("/")
if not base:
    sys.exit("Falta 'siteUrl' en data/site.js. Rellénalo y vuelve a ejecutar.")


def price_text(p):
    if p.get("price") == 0:
        return "Free"
    if not isinstance(p.get("price"), (int, float)):
        return "Coming soon"
    return f"${p['price']:.2f}" if p.get("currency", "USD") == "USD" else f"{p['price']} {p['currency']}"


def buyable(p):
    return p.get("status") == "available" and str(p.get("buyUrl", "")).startswith("https://")


def set_head(doc, title, desc, canonical, image, robots=None):
    doc = re.sub(r"<title>.*?</title>", f"<title>{e(title)}</title>", doc, flags=re.S)
    doc = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{e(desc)}">', doc)
    doc = re.sub(r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{e(canonical)}">', doc)
    doc = re.sub(r'<meta property="og:title" content="[^"]*">', f'<meta property="og:title" content="{e(title)}">', doc)
    doc = re.sub(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{e(desc)}">', doc)
    doc = re.sub(r'<meta property="og:image" content="[^"]*">', f'<meta property="og:image" content="{e(image)}">', doc)
    doc = re.sub(r'\s*<meta property="og:url" content="[^"]*">', "", doc)
    doc = doc.replace('<meta property="og:image"', f'<meta property="og:url" content="{e(canonical)}">\n  <meta property="og:image"', 1)
    doc = re.sub(r'\s*<meta name="robots" content="[^"]*">', "", doc)
    if robots:
        doc = doc.replace('<meta name="theme-color"', f'<meta name="robots" content="{robots}">\n  <meta name="theme-color"', 1)
    return doc


template = (ROOT / "product.html").read_text(encoding="utf-8")
today = date.today().isoformat()

# 1) static page per product
for p in products:
    url = f"{base}/{p['id']}.html"
    title = f"{p['name']} — {p['kind']} plugin (VST3) | DEEPSIDEDYST"
    desc = p.get("summary") or p.get("tagline") or ""
    doc = set_head(template, title, desc, url, f"{base}/{p['image']}")
    ld = {
        "@context": "https://schema.org", "@type": "SoftwareApplication", "name": p["name"],
        "applicationCategory": "MultimediaApplication", "operatingSystem": ", ".join(p.get("os") or []),
        "description": desc, "image": f"{base}/{p['image']}", "url": url,
        "brand": {"@type": "Brand", "name": "DEEPSIDEDYST"},
    }
    if isinstance(p.get("price"), (int, float)):
        ld["offers"] = {"@type": "Offer", "price": p["price"], "priceCurrency": p.get("currency", "USD")}
        if buyable(p):
            ld["offers"].update(url=p["buyUrl"], availability="https://schema.org/InStock")
    ld_tag = '  <script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False) + "</script>\n"
    doc = doc.replace("</head>", ld_tag + "</head>", 1)
    doc = doc.replace('<body data-page="product">', f'<body data-page="product" data-id="{e(p["id"])}">', 1)
    buy = (f'<p><a class="btn" href="{e(p["buyUrl"])}" rel="noopener">Buy now · {e(price_text(p))}</a></p>'
           if buyable(p) else f"<p>{e(price_text(p))}</p>")
    static = (
        '<div class="prose">\n'
        f'      <p><a href="index.html">&larr; All plugins</a></p>\n'
        f'      <h1>{e(p["name"])}</h1>\n'
        f'      <p>{e(p["kind"])} · {e(", ".join(p.get("formats") or []))} · {e(", ".join(p.get("os") or []))} · {e(price_text(p))}</p>\n'
        f'      <p><img src="{e(p["image"])}" alt="{e(p["name"])}" width="1280" height="800"></p>\n'
        + "".join(f"      <p>{e(d)}</p>\n" for d in p.get("description") or [])
        + ("      <h2>Features</h2>\n      <ul>\n" + "".join(f"        <li>{e(f)}</li>\n" for f in p.get("features") or []) + "      </ul>\n"
           if p.get("features") else "")
        + f"      {buy}\n    </div>"
    )
    doc = re.sub(r'(<main id="product" class="product">)\s*<div>.*?</div>(\s*</main>)', lambda m: m.group(1) + "\n    " + static + m.group(2), doc, flags=re.S)
    (ROOT / f"{p['id']}.html").write_text(doc, encoding="utf-8", newline="\n")

# 2) product.html = old links (product.html?id=...) -> redirect, not indexed
generic = set_head(template, "Plugin | DEEPSIDEDYST", "DEEPSIDEDYST plugin: features, formats, demo and price.",
                   f"{base}/product.html", f"{base}/assets/img/og-image.jpg", robots="noindex, follow")
(ROOT / "product.html").write_text(generic, encoding="utf-8", newline="\n")

# 3) index.html: static links + absolute head
idx = (ROOT / "index.html").read_text(encoding="utf-8")
names = ", ".join(f"{p['name']} ({p['kind'].lower()})" for p in products)
idx = set_head(idx, "DEEPSIDEDYST — VST3 plugins for producers",
               f"Independent VST3 plugins for music producers: {names}. Instant download.",
               f"{base}/", f"{base}/assets/img/og-image.jpg")
links = "".join(f'\n      <p class="line"><a href="{e(p["id"])}.html">{e(p["name"])} — {e(p["kind"])} · {e(price_text(p))}</a></p>' for p in products)
block = "<!--products-->" + links + "\n      <!--/products-->"
if "<!--products-->" in idx:
    idx = re.sub(r"<!--products-->.*?<!--/products-->", lambda m: block, idx, flags=re.S)
else:
    idx = re.sub(r'(<div class="grid" id="grid">)\s*<noscript>.*?</noscript>', lambda m: m.group(1) + "\n      " + block, idx, flags=re.S)
(ROOT / "index.html").write_text(idx, encoding="utf-8", newline="\n")

# 4) legal.html: absolute head
lg = (ROOT / "legal.html").read_text(encoding="utf-8")
lg = set_head(lg, "Licenses & privacy | DEEPSIDEDYST", "License terms, privacy and contact for DEEPSIDEDYST plugins.",
              f"{base}/legal.html", f"{base}/assets/img/og-image.jpg")
(ROOT / "legal.html").write_text(lg, encoding="utf-8", newline="\n")

# 5) sitemap + robots
urls = [("", "1.0")] + [(f"{p['id']}.html", "0.9") for p in products] + [("legal.html", "0.3")]
items = "\n".join(f"  <url><loc>{base}/{u}</loc><lastmod>{today}</lastmod><priority>{pr}</priority></url>" for u, pr in urls)
(ROOT / "sitemap.xml").write_text(
    '<?xml version="1.0" encoding="UTF-8"?>\n'
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + items + "\n</urlset>\n", encoding="utf-8")
(ROOT / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {base}/sitemap.xml\n", encoding="utf-8")
print(f"OK: {len(products)} páginas de producto, sitemap.xml con {len(urls)} URLs y robots.txt")
