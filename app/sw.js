/* لمة زمان — service worker
   الصفحة بتتجاب من الشبكة الأول، فلو عدّلت في التطبيق التعديل يظهر على طول.
   الأيقونات والخطوط والصور بتتخدم من الكاش مع تحديث في الخلفية، والتطبيق يفتح من غير نت. */
const CACHE = 'lemmat-zaman-v2';
const CORE = [
  './',
  'index.html',
  'manifest.json',
  '2-icon-192.png',
  '3-icon-512.png',
  '4-icon-maskable-512.png',
  '1-portrait.jpg',
  '5-lalezar.woff2',
  '../amiri-700.woff2',
  '../plex-400.woff2'
];

self.addEventListener('install', function (event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return Promise.all(CORE.map(function (url) {
        return cache.add(new Request(url, { cache: 'reload' })).catch(function () {});
      }));
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) {
        return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('message', function (event) {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

function isHTML(request) {
  if (request.mode === 'navigate') return true;
  return (request.headers.get('accept') || '').indexOf('text/html') !== -1;
}

self.addEventListener('fetch', function (event) {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js')) return;

  if (isHTML(request)) {
    event.respondWith(
      fetch(request, { cache: 'no-store' })
        .then(function (response) {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then(function (cache) { cache.put(request, copy); });
          }
          return response;
        })
        .catch(function () {
          return caches.match(request, { ignoreSearch: true })
            .then(function (hit) { return hit || caches.match('index.html'); });
        })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(function (hit) {
      const network = fetch(request).then(function (response) {
        if (response && response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE).then(function (cache) { cache.put(request, copy); });
        }
        return response;
      }).catch(function () { return hit; });
      return hit || network;
    })
  );
});
