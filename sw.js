/* BIOCASCAD service worker: uygulamayı çevrimdışı da açılabilir kılar. */
const CACHE = "biocascad-v14.4-1";
const BASE = "/BIOCASCAD/";
const CORE = [
  BASE,
  BASE + "index.html",
  BASE + "manifest.webmanifest",
  BASE + "launchericon-48x48.png",
  BASE + "launchericon-72x72.png",
  BASE + "launchericon-96x96.png",
  BASE + "launchericon-144x144.png",
  BASE + "launchericon-192x192.png",
  BASE + "launchericon-512x512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Harici istekler (ör. Ensembl API) doğrudan ağa gider.
  if (url.origin !== self.location.origin) return;

  // Sayfa: önce ağ (güncel sürüm), çevrimdışıysa önbellek.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(BASE, copy));
          return res;
        })
        .catch(() => caches.match(BASE))
    );
    return;
  }

  // Statik dosyalar: önce önbellek.
  event.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
      }
      return res;
    }))
  );
});
