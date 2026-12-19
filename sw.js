// Prikklok: offline beschikbaar maken. Verhoog VERSION bij elke nieuwe versie.
const VERSION = 'prikklok-v5';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // eigen bestanden: eerst online (voor updates), anders uit de cache
  if (url.origin === location.origin) {
    const fromCache = () => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html'));
    // alleen goede antwoorden bewaren; bij een fout (bijv. site offline) de bewaarde versie gebruiken
    e.respondWith(fetch(req).then(r => {
      if (!r.ok) return fromCache().then(c => c || r);
      const c = r.clone(); caches.open(VERSION).then(x => x.put(req, c)); return r;
    }).catch(fromCache));
    return;
  }
  // lettertype van Google Fonts: uit de cache, en bewaren voor offline
  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(n => { const c = n.clone(); caches.open(VERSION).then(x => x.put(req, c)); return n; })));
  }
});
