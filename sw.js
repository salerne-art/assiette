/* Juste une Assiette : garde l'appli sur le téléphone pour fonctionner sans connexion.
   - Page : la copie du téléphone tout de suite (ouverture immédiate), mise à jour en arrière-plan pour la prochaine ouverture.
   - Scripts versionnés : copie du téléphone d'abord ; une nouvelle version arrive avec un nouveau numéro.
   - Outils de lecture (photo, code-barres) et polices : gardés après le premier téléchargement.
   - Bases de produits en ligne : jamais gardées ici (l'appli garde elle-même les produits déjà scannés). */
const V = '20261204a';
const VERSION = 'assiette-' + V;
/* Les scripts sont gardés sous leur nom versionné, exactement comme la page les demande : aucune attente réseau après une mise à jour. */
const SHELL = ['./', 'index.html', ...['app.js', 'data.js', 'i18n.js', 'extension.js', 'mode.js'].map(f => f + '?v=' + V), 'logo.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'icon.svg', 'manifest.webmanifest'];
const TOOLS = ['cdn.jsdelivr.net', 'unpkg.com', 'tessdata.projectnaptha.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];
const DATA = ['openfoodfacts.org', 'openbeautyfacts.org', 'openproductsfacts.org', 'openpetfoodfacts.org'];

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
    /* Fichiers versionnés (?v=…) : la copie du téléphone d'abord, ouverture immédiate. */
    if (url.searchParams.has('v') || /\.(png|svg|webmanifest)$/.test(url.pathname)){
      e.respondWith(caches.open(VERSION).then(async c => {
        const hit = await c.match(req) || await c.match(req, {ignoreSearch: true}).then(h => url.searchParams.has('v') ? null : h);
        if (hit) return hit;
        try { const r = await fetch(req); if (r && r.ok) c.put(req, r.clone()); return r; }
        catch(err){ return (await c.match(req, {ignoreSearch: true})) || Response.error(); }
      }));
      return;
    }
    /* La page elle-même : la copie du téléphone tout de suite ; la version en ligne est rangée pour la prochaine ouverture. */
    e.respondWith(caches.open(VERSION).then(async c => {
      const net = fetch(req, {cache: 'no-cache'}).then(r => { if (r && r.ok) c.put(req, r.clone()); return r; });
      const cached = await c.match(req, {ignoreSearch: true}) || await c.match('index.html') || await c.match('./');
      if (!cached) return net.catch(() => Response.error());
      e.waitUntil(net.catch(() => {}));
      return cached;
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
