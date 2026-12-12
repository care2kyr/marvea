
const CACHE_NAME = "marvea-secure-v5";

const FILES = [
  "/MARVEA/",
  "/MARVEA/index.html",
  "/MARVEA/style.css",
  "/MARVEA/script.js",
  "/MARVEA/encryption.js",
  "/MARVEA/pin.js",
  "/MARVEA/manifest.json",
  "/MARVEA/icon.svg",
  "/MARVEA/marvea-apple-touch-icon.png"
];

/* =================================
   INSTALL
================================= */

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(FILES))
  );

  self.skipWaiting();
});


/* =================================
   ACTIVATE
================================= */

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


/* =================================
   FETCH — NETWORK FIRST
================================= */

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);

  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then(response => {
        if (response.ok) {
          const copy = response.clone();

          caches.open(CACHE_NAME).then(cache => {
            cache.put(event.request, copy);
          });
        }

        return response;
      })
      .catch(async () => {
        const cached = await caches.match(event.request);

        if (cached) return cached;

        if (event.request.mode === "navigate") {
          return caches.match("/MARVEA/index.html");
        }

        return new Response("Offline", {
          status: 503
        });
      })
  );
});
