/* Booper Money service worker — offline app shell cache. */
const CACHE = "booper-money-v18";
const SHELL = ["./", "index.html", "styles.css", "app.js", "sync.js", "manifest.webmanifest", "icon-192.png", "icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => {
      const network = fetch(e.request)
        .then((res) => {
          if (res.ok && new URL(e.request.url).origin === location.origin) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(e.request, copy));
          }
          return res;
        })
        .catch(() => hit);
      /* Network-first for code/markup so fixes land immediately; cache is offline fallback. */
      const code = /\.(?:html|js|css)(?:\?|$)/.test(e.request.url) || e.request.mode === "navigate";
      return code ? network.catch(() => hit) : (hit || network);
    })
  );
});
