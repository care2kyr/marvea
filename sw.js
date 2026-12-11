
const CACHE_NAME = "marvea-secure-v4";

const FILES = [
  "/marvea/",
  "/marvea/index.html",
  "/marvea/style.css",
  "/marvea/script.js",
  "/marvea/encryption.js",
  "/marvea/pin.js",
  "/marvea/manifest.json",
  "/marvea/icon.svg",
  "/marvea/marvea-apple-touch-icon.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(FILES))
  );

  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    )
  );

  self.clients.claim();
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;

  event.respondWith(
    caches.match(event.request).then(cached => {
      return cached || fetch(event.request);
    })
  );
});
