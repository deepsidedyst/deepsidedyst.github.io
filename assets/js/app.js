/* DEEPSIDEDYST store — no dependencies. Data: data/products.js + data/site.js */
(function () {
  "use strict";

  var SITE = window.DSD_SITE || {};
  // a product with "publishAt" (ISO date) stays hidden until that moment
  function isPublished(p) { return p.status !== "hidden" && !(p.publishAt && Date.now() < Date.parse(p.publishAt)); }
  var ALL = (window.DSD_PRODUCTS || []).filter(isPublished);
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function isBuyable(p) { return p.status === "available" && /^https?:\/\//.test(p.buyUrl || ""); }
  function priceText(p) {
    if (p.price === 0) return "Free";
    if (typeof p.price !== "number") return "Soon";
    try {
      return new Intl.NumberFormat("en-US", { style: "currency", currency: p.currency || "USD" }).format(p.price);
    } catch (e) { return p.price + " " + (p.currency || ""); }
  }
  function buyButton(p, cls) {
    cls = "btn" + (cls ? " " + cls : "");
    if (isBuyable(p)) return '<a class="' + cls + '" href="' + esc(p.buyUrl) + '" rel="noopener">' + (p.price === 0 ? "Download &middot; Free" : "Buy now &middot; " + esc(priceText(p))) + "</a>";
    return '<span class="' + cls + '" aria-disabled="true">Coming soon</span>';
  }
  function productUrl(p) { return encodeURIComponent(p.id) + ".html"; }

  /* ---------- shared ---------- */
  function fillShared() {
    $all("[data-ig]").forEach(function (a) {
      if (SITE.instagram) { a.href = SITE.instagram; a.target = "_blank"; a.rel = "noopener"; }
    });
    $all("[data-ig-handle]").forEach(function (el) { el.textContent = SITE.instagramHandle || "Instagram"; });
    $all("[data-email]").forEach(function (a) {
      if (SITE.email) { a.href = "mailto:" + SITE.email; if (a.hasAttribute("data-email-text")) a.textContent = SITE.email; }
      else if (SITE.instagram) { a.href = SITE.instagram; a.target = "_blank"; a.rel = "noopener"; }
    });
    $all(".store-name").forEach(function (el) { if (SITE.storeName) el.textContent = SITE.storeName; });
    $all("[data-year]").forEach(function (el) { el.textContent = SITE.year || new Date().getFullYear(); });
  }


  /* ---------- home ---------- */
  function cardHtml(p) {
    return '<a class="card" href="' + productUrl(p) + '">' +
      '<div class="img"><img src="' + esc(p.thumb || p.image) + '" alt="' + esc(p.name) + '" width="800" height="800" loading="lazy"></div>' +
      '<div class="info"><div><h2>' + esc(p.name) + '</h2><span class="kind">' + esc(p.kind || p.category) + "</span></div>" +
      '<span class="price">' + esc(priceText(p)) + "</span></div>" +
      '<p class="line">' + esc(p.tagline) + "</p>" +
      '<span class="more">VIEW PRODUCT &rarr;</span>' +
    "</a>";
  }
  function renderHome() {
    var grid = $("#grid");
    if (!grid) return;
    grid.innerHTML = ALL.length ? ALL.map(cardHtml).join("") : '<p class="line">New tools coming soon.</p>';
  }

  /* ---------- product ---------- */
  function setMeta(p) {
    if (document.body.getAttribute("data-id")) return;   // static page: head already built by tools/build_sitemap.py
    document.title = p.name + " — " + p.kind + " | DEEPSIDEDYST";
    var d = p.summary || p.tagline;
    var m = $('meta[name="description"]'); if (m) m.setAttribute("content", d);
    var set = function (prop, val) { var el = $('meta[property="' + prop + '"]'); if (el) el.setAttribute("content", val); };
    set("og:title", p.name + " | DEEPSIDEDYST"); set("og:description", d);
    var base = (SITE.siteUrl || "").replace(/\/$/, "");
    if (base) {
      set("og:image", base + "/" + p.image);
      var c = $('link[rel="canonical"]'); if (c) c.href = base + "/" + productUrl(p);
    }
    var ld = { "@context": "https://schema.org", "@type": "SoftwareApplication", name: p.name, applicationCategory: "MultimediaApplication",
      operatingSystem: (p.os || []).join(", "), description: d, image: base ? base + "/" + p.image : p.image, brand: { "@type": "Brand", name: "DEEPSIDEDYST" } };
    if (typeof p.price === "number") ld.offers = { "@type": "Offer", price: p.price, priceCurrency: p.currency || "USD" };
    if (isBuyable(p) && ld.offers) { ld.offers.url = p.buyUrl; ld.offers.availability = "https://schema.org/InStock"; }
    if ($('script[type="application/ld+json"]')) return;
    var s = document.createElement("script"); s.type = "application/ld+json"; s.textContent = JSON.stringify(ld); document.head.appendChild(s);
  }

  function demoHtml(p) {
    var d = p.demo;
    if (!d) return "";
    if (d.type === "video" && d.src) {
      return '<section class="sect demo"><h2>Demo</h2><video src="' + esc(d.src) + '"' + (d.poster ? ' poster="' + esc(d.poster) + '"' : "") + ' controls playsinline preload="none" muted></video></section>';
    }
    if (d.type === "audio" && d.tracks && d.tracks.length) {
      return '<section class="sect demo"><h2>Listen</h2>' + d.tracks.map(function (tr) {
        return '<div class="track" data-src="' + esc(tr.src) + '"><button class="play" type="button" aria-label="Play ' + esc(tr.title) + '">' + ICON_PLAY + "</button>" +
          '<div class="t">' + esc(tr.title) + '<div class="bar"><i></i></div></div><span class="tag">' + esc(tr.tag || "") + "</span></div>";
      }).join("") + "</section>";
    }
    return "";
  }
  var ICON_PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2l10 6-10 6z"/></svg>';
  var ICON_PAUSE = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 2h4v12H3zM9 2h4v12H9z"/></svg>';

  function renderProduct() {
    var root = $("#product");
    if (!root) return;
    var id = document.body.getAttribute("data-id") || new URLSearchParams(location.search).get("id");
    var p = ALL.filter(function (x) { return x.id === id; })[0];
    // old links (product.html?id=...) go to the product's own page
    if (p && !document.body.getAttribute("data-id")) { location.replace(productUrl(p)); return; }
    if (!p) {
      document.title = "Not found | DEEPSIDEDYST";
      root.innerHTML = '<div class="prose"><h1>Not found</h1><p>This tool does not exist or is not public yet.</p><p><a class="btn" href="index.html">All plugins</a></p></div>';
      return;
    }
    setMeta(p);
    var gallery = p.gallery && p.gallery.length ? p.gallery : [{ src: p.image, alt: p.name }];
    root.innerHTML =
      '<a class="back" href="index.html">&larr; ALL PLUGINS</a>' +
      '<section class="top">' +
        '<div class="gallery"><div class="main"><img id="main-img" src="' + esc(gallery[0].src) + '" alt="' + esc(gallery[0].alt || p.name) + '" width="1280" height="800"></div>' +
          (gallery.length > 1 ? '<div class="thumbs">' + gallery.map(function (g, i) {
            return '<button type="button" aria-current="' + (i === 0) + '" data-src="' + esc(g.src) + '" data-alt="' + esc(g.alt || "") + '" aria-label="' + esc(g.alt || "Image " + (i + 1)) + '"><img src="' + esc(g.src) + '" alt="" loading="lazy"></button>';
          }).join("") + "</div>" : "") +
        "</div>" +
        '<aside class="buybox">' +
          '<p class="kind">' + esc(p.kind || p.category) + "</p>" +
          "<h1>" + esc(p.name) + "</h1>" +
          '<p class="tagline">' + esc(p.tagline) + "</p>" +
          '<p class="price">' + esc(priceText(p)) + "</p>" +
          '<div id="buy-main">' + buyButton(p, "block") + "</div>" +
          (isBuyable(p) ? '<p class="note">Secure checkout on <span class="store-name">Gumroad</span>. Instant download.</p>'
                        : '<p class="note">Not on sale yet. Follow <a href="#" data-ig><span data-ig-handle>Instagram</span></a> for the drop.</p>') +
          '<dl class="specs">' +
            "<div><dt>Formats</dt><dd>" + esc((p.formats || []).join(" · ")) + "</dd></div>" +
            "<div><dt>System</dt><dd>" + esc((p.os || []).join(" · ")) + (p.osNote ? '<span class="os-note">' + esc(p.osNote) + "</span>" : "") + "</dd></div>" +
          "</dl>" +
        "</aside>" +
      "</section>" +
      '<section class="sect cols">' +
        '<div class="desc"><h2>Overview</h2>' + (p.description || []).map(function (d) { return "<p>" + esc(d) + "</p>"; }).join("") + "</div>" +
        '<div><h2>Features</h2><ul class="features">' + (p.features || []).map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul></div>" +
      "</section>" +
      demoHtml(p) +
      '<div class="mobile-buy" id="mobile-buy"><strong>' + esc(p.name) + "</strong>" + buyButton(p) + "</div>";
    fillShared();

    var main = $("#main-img");
    $all(".thumbs button", root).forEach(function (b) {
      b.addEventListener("click", function () {
        $all(".thumbs button", root).forEach(function (x) { x.setAttribute("aria-current", x === b); });
        main.style.opacity = 0;
        setTimeout(function () { main.src = b.getAttribute("data-src"); main.alt = b.getAttribute("data-alt"); main.style.opacity = 1; }, reduceMotion ? 0 : 150);
      });
    });

    var bar = $("#mobile-buy"), box = $("#buy-main");
    if (bar && box && "IntersectionObserver" in window) {
      document.body.classList.add("has-mobile-buy");
      new IntersectionObserver(function (en) { bar.classList.toggle("show", !en[0].isIntersecting && en[0].boundingClientRect.top < 0); }).observe(box);
    }
    initTracks(root);
  }

  function initTracks(root) {
    var rows = $all(".track", root);
    if (!rows.length) return;
    var audio = new Audio(), current = null;
    audio.preload = "none";
    function setState(row, on) { row.classList.toggle("playing", on); $(".play", row).innerHTML = on ? ICON_PAUSE : ICON_PLAY; }
    rows.forEach(function (row) {
      row.addEventListener("click", function () {
        if (current === row) { if (audio.paused) { audio.play(); setState(row, true); } else { audio.pause(); setState(row, false); } return; }
        if (current) { setState(current, false); $(".bar i", current).style.width = 0; }
        current = row; audio.src = row.getAttribute("data-src"); audio.play(); setState(row, true);
      });
    });
    audio.addEventListener("timeupdate", function () { if (current && audio.duration) $(".bar i", current).style.width = (audio.currentTime / audio.duration * 100) + "%"; });
    audio.addEventListener("ended", function () {
      if (!current) return;
      setState(current, false); $(".bar i", current).style.width = 0;
      var next = rows[rows.indexOf(current) + 1]; current = null;
      if (next) next.click();
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    fillShared();
    renderHome();
    renderProduct();
  });
})();
