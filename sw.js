// Offline-Cache für MyGM: Erst aus dem Cache laden, im Hintergrund aktualisieren + CDN-Bilder cachen.
const CACHE = 'mygm-1797465016-v24';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  const isNbaCdn = u.hostname === 'cdn.nba.com';
  if (u.origin !== location.origin && !isNbaCdn) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req, { ignoreSearch: !isNbaCdn }) || (!isNbaCdn && req.mode === 'navigate' ? await c.match('./index.html') : null);
    const net = fetch(req, isNbaCdn ? { mode: 'cors', cache: 'default' } : undefined).then(res => {
      if (res && (res.ok || (isNbaCdn && res.type === 'opaque'))) c.put(req, res.clone());
      return res;
    }).catch(() => null);
    return hit || (await net) || (isNbaCdn ? new Response('', { status: 504 }) : new Response('Offline', { status: 503 }));
  }));
});
