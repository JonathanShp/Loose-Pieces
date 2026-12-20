// Offline-first service worker: precache everything, serve from cache, update in the background.
// Chess.com API calls are never cached here; the app keeps what it needs in localStorage.
const V = 'loosepieces-v9';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'fonts/intertight.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'js/app.js', 'js/board.js', 'js/ccom.js', 'js/core.js', 'js/data-lessons.js', 'js/data-openings.js', 'js/data-openings2.js', 'js/data-puzzles.js', 'js/felt.js', 'js/data-plans.js', 'js/pieces.js', 'js/train.js', 'sfx/bad.mp3', 'sfx/bell.mp3', 'sfx/chip.mp3', 'sfx/ok.mp3', 'sfx/select.mp3', 'sfx/step.mp3', 'sfx/tap.mp3', 'sfx/tick.mp3', 'sfx/win.mp3', 'vendor/chess.js', 'vendor/stockfish-19-lite-single.js', 'vendor/stockfish-19-lite-single.wasm'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('loosepieces-') && k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => {
    const net = fetch(e.request).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(V).then((c) => c.put(e.request, cp)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
