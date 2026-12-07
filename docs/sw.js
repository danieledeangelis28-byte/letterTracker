const CACHE_NAME = "watchlist-tracker-v20";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./manifest.json?v=3"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            // Salva data.json senza query string ?t=... così funziona anche offline
            const cacheKey = url.pathname.endsWith("/data.json")
              ? new Request(url.origin + url.pathname)
              : request;
            cache.put(cacheKey, clone);
          });
        }
        return response;
      })
      .catch(() => {
        const fallbackKey = url.pathname.endsWith("/data.json")
          ? new Request(url.origin + url.pathname)
          : request;
        return caches.match(fallbackKey);
      })
  );
});