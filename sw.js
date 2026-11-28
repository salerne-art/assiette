/* Juste une Assiette : garde l'appli sur le téléphone pour fonctionner sans connexion.
   - Fichiers de l'appli : servis depuis le téléphone, mis à jour en arrière-plan (visibles à l'ouverture suivante).
   - Outils de lecture (photo, code-barres) et polices : gardés après le premier téléchargement.
   - Bases de produits en ligne : jamais gardées ici (l'appli garde elle-même les produits déjà scannés). */
const VERSION = 'assiette-2026-11-28';
const SHELL = ['./', 'index.html', 'app.js', 'data.js', 'i18n.js', 'extension.js', 'logo.png', 'icon-192.png', 'icon-512.png', 'icon.svg', 'manifest.webmanifest'];
const TOOLS = ['cdn.jsdelivr.net', 'unpkg.com', 'tessdata.projectnaptha.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];
const DATA = ['openfoodfacts.org', 'openbeautyfacts.org', 'openproductsfacts.org'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== 'assiette-outils').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (DATA.some(h => url.hostname.endsWith(h))) return;

  if (url.origin === self.location.origin){
    e.respondWith(caches.open(VERSION).then(async c => {
      const hit = await c.match(req, {ignoreSearch: true});
      const net = fetch(req).then(r => { if (r && r.ok) c.put(req, r.clone()); return r; }).catch(() => null);
      return hit || (await net) || c.match('index.html');
    }));
    return;
  }

  if (TOOLS.some(h => url.hostname.endsWith(h))){
    e.respondWith(caches.open('assiette-outils').then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      try { const r = await fetch(req); if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }
      catch(err){ return Response.error(); }
    }));
  }
});
