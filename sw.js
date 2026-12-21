/* جرين ليف — تخزين التطبيق كله على الجهاز عشان يفتح من غير نت */
const CACHE = 'greenlife-v4';
const SHELL = [
  './',
  'index.html',
  'app.css',
  'core.js',
  'views.js',
  'manifest.webmanifest',
  'img/icon-192.png',
  'img/icon-512.png',
  'fonts/cairo-arabic.woff2',
  'fonts/cairo-latin.woff2'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())
  );
  // مكتبة سوبابيز كبيرة — بتتحفظ في الخلفية من غير ما تعطّل التثبيت
  caches.open(CACHE).then((c) => c.add('vendor/supabase.js')).catch(() => {});
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;   // مكتبة Supabase بتتحمّل من النت وقت الحاجة بس
  e.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match('index.html'));
    })
  );
});
