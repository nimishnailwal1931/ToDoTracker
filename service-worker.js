const CACHE_NAME = "journey-cache-v2";
const ASSETS = [
  "./",
  "./index.html",
  "./css/style.css",
  "./css/dashboard.css",
  "./css/calendar.css",
  "./css/timeline.css",
  "./css/responsive.css",
  "./css/animations.css",
  "./js/app.js",
  "./js/storage.js",
  "./js/tasks.js",
  "./js/calendar.js",
  "./js/dashboard.js",
  "./js/charts.js",
  "./js/demo-data.js",
  "./js/timeline.js",
  "./js/heatmap.js",
  "./js/achievements.js",
  "./js/settings.js",
  "./js/notifications.js",
  "./js/utils.js",
  "./manifest.json",
  "./assets/icons/icon.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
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
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);
  const sameOrigin = url.origin === self.location.origin;

  event.respondWith(
    (sameOrigin
      ? fetch(event.request)
          .then((response) => {
            if (!response || response.status !== 200 || response.type !== "basic") return response;
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
            return response;
          })
          .catch(() => caches.match(event.request).then((cached) => cached || caches.match("./index.html")))
      : caches.match(event.request).then((cached) => {
          if (cached) return cached;
          return fetch(event.request);
        }))
  );
});
