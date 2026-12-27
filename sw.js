/* Verbum Studio — Offline-First Service Worker (iOS Safari & Android Chrome PWA) */
const CACHE_NAME = 'verbum-studio-v18';

const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './storage-idb.js',
  './pdf-bible-importer.js',
  './pdf-generator.js',
  './sermon-engine.js',
  './translator.js',
  './bible-meta.js',
  './scripture-corpus.js',
  './commentaries.js',
  './commentaries-extra.js',
  './concordance.js',
  './cross-references.js',
  './manifest.webmanifest',
  './icon.svg',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Only cache same-origin app assets; let external Bible/AI APIs go straight to network
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return res;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
