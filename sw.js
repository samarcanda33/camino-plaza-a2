// Service worker: funcionament offline i càrrega ràpida.
// Quan publiquis canvis de codi, puja el número de VERSION perquè els mòbils s'actualitzin.
const VERSION = "v6";
const SHELL = `cap-shell-${VERSION}`, DATA = "cap-data";
const FILES = ["./", "index.html", "css/app.css", "js/app.js", "js/store.js", "js/bank.js", "js/messages.js",
  "manifest.webmanifest", "icons/logo.png", "icons/icon-192.png", "icons/icon-512.png", "icons/favicon-32.png", "data/topics.json"];

self.addEventListener("install", e => { e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("cap-shell-") && k !== SHELL).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // index.json: primer la xarxa (per veure preguntes noves); sense connexió, la còpia desada
  if (url.pathname.endsWith("/data/index.json")) {
    e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(DATA).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
    return;
  }
  // fitxers de preguntes: porten ?v=hash, així que la còpia desada sempre és vàlida
  if (url.pathname.includes("/data/questions/")) {
    e.respondWith(caches.open(DATA).then(async c => (await c.match(e.request)) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })));
    return;
  }
  // codi de l'app: primer la còpia desada i s'actualitza en segon pla
  e.respondWith(caches.match(e.request).then(hit => {
    const net = fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(SHELL).then(x => x.put(e.request, c)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
