// Offline-Cache. VERSION bei jedem Update ändern, dann holen sich alle Geräte den neuen Stand als Ganzes.
const VERSION = 'heisse-kufen-b3aad4e42f';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'lib/three.min.js', 'lib/schriften.css', 'data.js', 'map.js', 'einsatz.js', 'fob.js', 'neu.js', 'funk.js', 'sim.js', 'feldzug.js', 'models.js', 'view.js', 'karte.js', 'ui.js', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-512-maskable.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('heisse-kufen-') && n !== VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(m => m || fetch(e.request)));
});
