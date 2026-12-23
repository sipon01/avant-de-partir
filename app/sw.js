// L'application s'ouvre depuis la copie locale, même quand le Wi-Fi faiblit
// près de la porte, puis se met à jour en arrière-plan pour la fois suivante.
const CACHE = "avant-de-partir-v2";
const FICHIERS = [
  "./",
  "index.html",
  "styles.css",
  "dictee.js",
  "app.js",
  "manifest.webmanifest",
  "icons/icon-180.png",
  "icons/icon-192.png",
  "icons/icon-512.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((noms) => Promise.all(noms.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const requete = e.request;
  if (requete.method !== "GET" || new URL(requete.url).origin !== location.origin) return;

  const reseau = fetch(requete).then(async (reponse) => {
    if (reponse.ok) {
      const cache = await caches.open(CACHE);
      await cache.put(requete, reponse.clone());
    }
    return reponse;
  });

  e.waitUntil(reseau.catch(() => {}));
  e.respondWith(caches.match(requete, { ignoreSearch: true }).then((copie) => copie || reseau));
});
