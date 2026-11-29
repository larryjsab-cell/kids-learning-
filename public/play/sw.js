/* Offline support for the game at /play.
   The page itself is network-first, because the site decides per visit whether
   the player gets the free games or the full Club game. Everything else is
   cache-first. Bump CACHE whenever game files change. */
const CACHE = 'tl-play-v1';
const SHELL = [
  '/play/manifest.webmanifest', '/play/icon.svg', '/play/css/style.css',
  '/play/js/icons.js', '/play/js/data.js', '/play/js/audio.js', '/play/js/app.js', '/play/js/strokes.js', '/play/js/trace.js', '/play/js/games.js', '/play/js/draw.js', '/play/js/adventures.js', '/play/js/race.js', '/play/js/dig.js', '/play/js/rocket.js', '/play/js/kit.js', '/play/js/sort.js', '/play/js/jar.js', '/play/js/volcano.js', '/play/js/doctor.js', '/play/js/fire.js', '/play/js/spell.js', '/play/js/trash.js', '/play/js/zoo.js', '/play/assets/voice/manifest.json', '/play/assets/img/x-ray.svg',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function networkFirst(request) {
  return fetch(request).then(res => {
    if (res && res.ok) {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(request, copy));
    }
    return res;
  }).catch(() => caches.match(request));
}

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || !url.pathname.startsWith('/play')) return;
  // Login pages and the play page itself always ask the server first.
  if (e.request.mode === 'navigate' || url.pathname.startsWith('/play/login') || url.pathname.endsWith('/assets/voice/manifest.json')) {
    e.respondWith(networkFirst(e.request));
    return;
  }
  e.respondWith(caches.match(e.request).then(hit => {
    const net = fetch(e.request).then(res => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
      }
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
