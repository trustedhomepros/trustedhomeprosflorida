// Trusted Home Pros – minimal service worker (installable app + offline fallback)
const CACHE = 'thp-v43';
const CORE = ['index.html', 'add-to-home-screen.html', 'pwa.js', 'manifest.json', 'reviews.json',
  'icon-192.png', 'logo.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'favicon.svg', 'thp-brand.css?v=20261228amz2', 'thp-meta.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Network first (so listings are always current); fall back to the saved copy when offline.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : undefined)))
  );
});
