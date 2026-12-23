/* Contador propio: sin cookies. Para no contarte a ti, abre tu web una vez con ?nocontar=1 (y ?nocontar=0 para volver). */
(function () {
  var s = document.currentScript, api = s.dataset.api, site = s.dataset.site, base = s.dataset.base || "/";
  var q = new URLSearchParams(location.search);
  try {
    if (q.get("nocontar") === "1") localStorage.setItem("nocontar", "1");
    if (q.get("nocontar") === "0") localStorage.removeItem("nocontar");
    if (localStorage.getItem("nocontar")) return;
  } catch (e) {}
  if (navigator.webdriver && !window.__test) return;
  var path = location.pathname;
  if (path.indexOf(base) === 0) path = "/" + path.slice(base.length);
  path = path.replace(/index\.html$/, "");
  if (q.get("id")) path += "?id=" + q.get("id");
  var ref = "";
  try { if (document.referrer) { var h = new URL(document.referrer).hostname; ref = h === location.hostname ? "-" : h; } } catch (e) {}
  if (q.get("utm_source")) ref = q.get("utm_source");
  function send(type, label) {
    fetch(api, { method: "POST", mode: "no-cors", keepalive: true, credentials: "omit",
      body: JSON.stringify({ s: site, t: type, p: path, r: ref, l: label || "" }) }).catch(function () {});
  }
  send("v");
  function click(e) {
    var a = e.target.closest && e.target.closest('a[href*="gumroad.com"]');
    if (!a || (e.type === "auxclick" && e.button !== 1)) return;
    var m = new URL(a.href).pathname.match(/^\/l\/([^/]+)/);
    send("c", m ? m[1].toLowerCase() : "tienda");
  }
  document.addEventListener("click", click, true);
  document.addEventListener("auxclick", click, true);
})();
