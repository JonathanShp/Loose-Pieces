// Offline-first service worker: precache the app and serve it from cache.
// Chess.com API calls are never cached here; the app keeps what it needs in localStorage.
// Coach recordings live in their own cache: their names change when the sound changes, so they survive app updates.
const V = 'loosepieces-v14', VOICE = 'lpvoice-1';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'fonts/intertight.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
  ...['analyze', 'app', 'board', 'ccom', 'coach', 'core', 'data-demos', 'data-lessons', 'data-lines', 'data-openings', 'data-openings2', 'data-plans', 'data-puzzles', 'data-voice', 'explain', 'felt', 'games', 'model', 'openings', 'pieces', 'train'].map((f) => `js/${f}.js`),
  ...['bad', 'bell', 'chip', 'ok', 'select', 'step', 'tap', 'tick', 'win'].map((f) => `sfx/${f}.mp3`), 'vendor/chess.js', 'vendor/stockfish-19-lite-single.js', 'vendor/stockfish-19-lite-single.wasm'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('loosepieces-') && k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.includes('/voice/')) return e.respondWith(caches.open(VOICE).then(async (c) => (await c.match(u.pathname)) || fetch(e.request).then((r) => { if (r.status === 200) c.put(u.pathname, r.clone()); return r; })));
  // Files come from this version's cache only, so old and new code never mix.
  e.respondWith(caches.open(V).then((c) => c.match(e.request, { ignoreSearch: true })).then((hit) => hit || fetch(e.request)));
});
