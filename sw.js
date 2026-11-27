/* Réseau d'abord (les mises à jour arrivent tout de suite), copie locale si pas de connexion. */
const CACHE = 'assiette-v3';
const SHELL = ['./', 'index.html', 'app.js', 'data.js', 'i18n.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.hostname.includes('openfoodfacts')) return;
  const own = u.origin === location.origin;
  if (own){
    e.respondWith(fetch(e.request).then(res => {
      if (res.ok){ const c = res.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); }
      return res;
    }).catch(() => caches.match(e.request)));
  } else if (/unpkg|jsdelivr|fonts/.test(u.hostname)){
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => {
      if (res.ok){ const c = res.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); }
      return res;
    })));
  }
});
