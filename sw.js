const CACHE = 'caderno-ti-v3';
const FILES = ['/', '/index.html', '/manifest.webmanifest', '/icon.svg'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(FILES);
    try {
      // lista.json é gerada pelo build.mjs e traz todas as páginas da biblioteca
      const r = await fetch('/docs/lista.json', { cache: 'no-store' });
      if (r.ok) {
        const urls = await r.json();
        await Promise.all(urls.map(u => c.add(u).catch(() => {})));
      }
    } catch (err) {}
  })());
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Responde na hora com o que está guardado e atualiza em segundo plano.
// Em sinal ruim (ônibus) a página abre rápido; a versão nova aparece na abertura seguinte.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (new URL(req.url).pathname.startsWith('/videos/') || req.headers.has('range')) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || (await c.match('/index.html'));
  })());
});
