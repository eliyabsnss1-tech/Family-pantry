const V = 'pantry-v4';
const SHELL = [
  './', './index.html', './styles.css', './app.js', './store.js', './store-demo.js', './store-firebase.js',
  './firebase-config.js', './presets.js', './i18n.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png',
];
const FIREBASE = 'pantry-firebase-v1';

// GitHub's servers keep copies of files for up to 10 minutes. A unique ?fresh= on each request skips those
// copies, so a reload right after an update gets the new files (and the app doesn't reload in a loop).
const fresh = (u) => { const x = new URL(u, self.location.href); x.searchParams.set('fresh', Date.now()); return x.href; };

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(V)
    .then((c) => Promise.all(SHELL.map((u) => fetch(fresh(u), { cache: 'no-store' }).then((res) => { if (res.ok) return c.put(u, res); }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== V && k !== FIREBASE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // The Firebase library files never change for a given version: cache-first so the app opens offline.
  if (url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/')) {
    e.respondWith(caches.open(FIREBASE).then(async (c) => (await c.match(req)) || fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; })));
    return;
  }

  if (url.origin !== location.origin) return; // database traffic goes straight to Firebase
  if (url.pathname.endsWith('/version.json')) return; // update check must always hit the server

  // App files: network first (so updates show up right away), cache when offline.
  e.respondWith(
    fetch(req.mode === 'navigate' ? fresh('./index.html') : fresh(req.url), { cache: 'no-store' }).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(V).then((c) => c.put(req.mode === 'navigate' ? './index.html' : req, copy)); }
      return res;
    }).catch(async () => (await caches.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error())),
  );
});
