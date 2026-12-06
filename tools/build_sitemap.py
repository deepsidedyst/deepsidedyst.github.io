"""Genera sitemap.xml y robots.txt a partir de data/site.js (siteUrl) y data/products.js.

Uso:  python tools/build_sitemap.py
Antes rellena "siteUrl" en data/site.js, p. ej. "https://tuusuario.github.io/deepsidedyst-web".
"""
import json
import pathlib
import sys
from datetime import date

ROOT = pathlib.Path(__file__).resolve().parent.parent


def load(name):
    txt = (ROOT / "data" / name).read_text(encoding="utf-8")
    body = txt[txt.index("=") + 1:].strip().rstrip(";")
    return json.loads(body)


site = load("site.js")
products = load("products.js")
base = (site.get("siteUrl") or "").rstrip("/")
if not base:
    sys.exit("Falta 'siteUrl' en data/site.js. Rellénalo y vuelve a ejecutar.")

today = date.today().isoformat()
urls = ["", "legal.html"] + [f"product.html?id={p['id']}" for p in products if p.get("status") != "hidden"]
items = "\n".join(
    f"  <url><loc>{base}/{u.replace('&', '&amp;')}</loc><lastmod>{today}</lastmod></url>" for u in urls
)
(ROOT / "sitemap.xml").write_text(
    '<?xml version="1.0" encoding="UTF-8"?>\n'
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + items + "\n</urlset>\n",
    encoding="utf-8",
)
(ROOT / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {base}/sitemap.xml\n", encoding="utf-8")
print(f"OK: sitemap.xml con {len(urls)} URLs y robots.txt")
