/* DAD BUD offline cache. Bump CACHE when you upload a new index.html and want old copies dropped at once. */
const CACHE = 'dadbud-v2';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => Promise.all(ASSETS.map((a) => c.add(a).catch(() => null))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    const cached = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req).then((res) => { if (res && res.ok) cache.put(req, res.clone()); return res; }).catch(() => cached);
    if (req.mode === 'navigate') {
      // Fresh page when the network answers quickly, cached page on a weak or missing signal.
      const slow = new Promise((resolve) => setTimeout(() => resolve(cached), 2500));
      return Promise.race([net, slow]).then((r) => r || net);
    }
    return cached || net;
  }));
});
