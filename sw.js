/* Game Bite service worker — offline games, fresh updates first. */
const CACHE = 'game-bite-v3';

const PRECACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon.svg',
  './games/math-grade-2/',
  './games/math-grade-5/',
  './games/math-grade-6/',
  './games/daria-words/',
  './games/snake-fruit/',
  './games/ugh-taxi/',
  './games/breakout/',
  './games/memory-pairs/',
  './games/simon/',
  './games/whack-a-mole/',
  './games/2048/',
  './games/sky-roads/',
  './lib/three-0.188.0/three.module.min.js',
  './games/neon-courier/',
  './lib/pixi-8.24.0/pixi.min.mjs',
  './lib/tone-15.1.22/Tone.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.all(
        PRECACHE.map((url) => cache.add(url).catch(() => { /* one miss must not break install */ }))
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // fonts / external: let the network handle it

  const isPage = req.mode === 'navigate' ||
    (req.headers.get('accept') || '').includes('text/html');

  if (isPage) {
    // Network-first: updates show immediately; cache is the offline fallback.
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true })
          .then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }

  // Cache-first for icons / manifest / static assets, refreshed in background.
  event.respondWith(
    caches.match(req).then((hit) => {
      const refresh = fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => hit);
      return hit || refresh;
    })
  );
});
