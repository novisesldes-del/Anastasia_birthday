const CACHE_NAME = 'anastasia-birthday-v1';
const CORE_FILES = [
  './', './index.html', './manifest.webmanifest',
  './assets/pozdravlenie.mp4', './assets/poster.jpg', './assets/sweeper.png'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(CORE_FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.headers.has('range')) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request.url);
      if (!cached) return fetch(request);
      const blob = await cached.blob();
      const range = request.headers.get('range').match(/bytes=(\d+)-(\d*)/);
      if (!range) return cached;
      const start = Number(range[1]);
      const end = range[2] ? Math.min(Number(range[2]), blob.size - 1) : blob.size - 1;
      const chunk = blob.slice(start, end + 1);
      return new Response(chunk, { status: 206, statusText: 'Partial Content', headers: {
        'Content-Type': cached.headers.get('Content-Type') || 'video/mp4',
        'Content-Range': `bytes ${start}-${end}/${blob.size}`,
        'Accept-Ranges': 'bytes', 'Content-Length': String(chunk.size)
      }});
    })());
    return;
  }
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
    if (response.ok && request.method === 'GET') {
      const copy = response.clone();
      caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
    }
    return response;
  }).catch(() => caches.match('./index.html'))));
});
