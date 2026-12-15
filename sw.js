// Neko Powan PWA revision 3. Does not access or change save storage.
const PREFIX = 'neko-powan-pwa-';
const CACHE = PREFIX + '3';
const scope = self.registration.scope;
const url = path => new URL(path, scope).href;
const CORE = ['./index.html','./game.js?v=03664','./manifest.webmanifest?v=3','./icon-192.png','./icon-512.png','./icon-maskable-192.png?v=3','./icon-maskable-512.png?v=3'];
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CORE.map(path => new Request(url(path), {cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await Promise.all((await caches.keys()).filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(scope) || req.headers.has('range')) return;
  if (req.mode !== 'navigate' && !CORE.some(path => url(path) === req.url) && !req.url.startsWith(url('./assets/'))) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(req);
      if (response.ok && response.type === 'basic') {
        try { await cache.put(req, response.clone()); } catch (_) { /* quota must not break online play */ }
      }
      return response;
    } catch (error) {
      const saved = await cache.match(req);
      if (saved) return saved;
      if (req.mode === 'navigate') {
        const home = await cache.match(url('./index.html'));
        if (home) return home;
      }
      return Response.error();
    }
  })());
});
