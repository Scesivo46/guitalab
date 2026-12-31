/* Guarda una copia de la app para usarla sin conexión.
   Primero intenta la red (así siempre ves la última versión) y, si falla, usa la copia. */
const COPIA = "guitalab-5";
const ARCHIVOS = ["./","index.html","css/estilo.css","datos/lecciones.js","datos/canciones.js","datos/acordes.js","js/estado.js","js/audio.js","js/afinador.js","js/letra.js","js/tono.js","js/pantallas.js","js/app.js","manifest.webmanifest","iconos/icono.svg","iconos/icono-192.png","iconos/icono-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(COPIA).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith("guitalab-") && x !== COPIA).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(COPIA).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, {ignoreSearch:true})));
});
