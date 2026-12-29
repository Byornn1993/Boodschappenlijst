// Service worker van Boodschappenlijst: de app opent ook zonder bereik.
// De pagina komt eerst van het netwerk (zo zie je updates meteen), zonder bereik uit de cache.
// Iconen, het Supabase-script en lettertypes komen uit de cache en worden op de achtergrond ververst.
// De database (supabase.co) gaat nooit via de cache: daarvoor heeft de app een eigen wachtrij.
const CACHE = "lists-v151";
const SUPABASE_JS = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.117.3/dist/umd/supabase.js";
const SHELL = ["./", "manifest.webmanifest", "icon.svg", "apple-touch-icon.png", "pwa-192.png", "pwa-512.png", SUPABASE_JS]; // lists-v76: opstartbeelden niet meer vooraf (zie splash())
const INDEX = new URL("./", self.registration.scope).href;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => (k.startsWith("lists-") && k !== CACHE) || (k.startsWith("splash-seizoen") && k !== SPLASH)).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Pagina: netwerk, maar na 4 seconden zonder antwoord de bewaarde versie.
// "no-cache": altijd bij GitHub navragen of er een nieuwe versie is, niet de browsercache van 10 minuten gebruiken.
async function page(req) {
  const cache = await caches.open(CACHE);
  const net = fetch(req.url, { cache: "no-cache", credentials: "same-origin" }).then(res => { if (res.ok) cache.put(INDEX, res.clone()); return res; });
  net.catch(() => {});
  const late = new Promise(r => setTimeout(r, 4000)).then(() => cache.match(INDEX));
  try {
    const first = await Promise.race([net, late]);
    if (first) return first;
    return await net;
  } catch (e) {
    return (await cache.match(INDEX)) || Response.error();
  }
}

// Netwerk eerst (geen browsercache), bij offline de bewaarde versie.
async function fresh(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req.url, { cache: "no-cache", credentials: "same-origin" });
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch (e) {
    return (await cache.match(req)) || Response.error();
  }
}

// Overige bestanden: meteen uit de cache, en op de achtergrond een nieuwe versie ophalen.
async function asset(req, e) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  const net = fetch(req).then(res => { if (res.ok || res.type === "opaque") cache.put(req, res.clone()); return res; });
  if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
  return net;
}

// Opstartbeelden (splash/…jpg) en, sinds lists-v149, de bergfoto (achtergrond/…jpg; nieuwe foto = nieuwe bestandsnaam): eigen bewaarplek die een update overleeft. Pas ophalen als het beeld nodig is (alleen het huidige seizoen),
// daarna altijd uit deze bewaarplek: zo wordt elk beeld maar één keer gedownload (2/12, Bjorn: zuinig met data, offline hoeft niet per se).
const SPLASH = "splash-seizoen-4"; // lists-v110: opnieuw vullen (zoals Aurum v85), want -3 kon een oud beeld uit de browsercache bevatten; oude bewaarplekken worden gewist
async function splash(req) {
  const c = await caches.open(SPLASH);
  const hit = await c.match(req, { ignoreSearch: true });
  if (hit) return hit;
  // "no-cache": altijd bij GitHub navragen of het beeld nog klopt (anders kan een oud beeld uit de browsercache van ±10 min blijven hangen).
  const res = await fetch(req, { cache: "no-cache" });
  if (res.ok) c.put(req, res.clone());
  return res;
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // lists-v128: de Wand-app (map wand/) is een aparte app en gaat nooit via deze service worker of zijn cache.
  if (url.origin === self.location.origin && url.pathname.includes("/wand/")) return;
  if (req.mode === "navigate" && url.href.startsWith(self.registration.scope)) return e.respondWith(page(req));
  // Manifest (naam + icoon van de app): altijd eerst het netwerk, zodat een naamswijziging meteen zichtbaar is.
  if (url.href.startsWith(self.registration.scope) && url.pathname.endsWith(".webmanifest"))
    return e.respondWith(fresh(req));
  if (url.href.startsWith(self.registration.scope) && /\/(splash|achtergrond)\//.test(url.pathname) && url.pathname.endsWith(".jpg")) return e.respondWith(splash(req));
  const own = url.href.startsWith(self.registration.scope) && !url.pathname.endsWith("/sw.js");
  if (own || req.url === SUPABASE_JS || url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com")
    e.respondWith(asset(req, e));
});
