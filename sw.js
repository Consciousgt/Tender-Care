/**
 * Tender Care Schools — Service Worker v1.0
 * Offline-first app shell caching for iOS & Android PWA
 */
const CACHE_NAME = 'tendercare-bursariq-v4';
const OFFLINE_URL = './index.html';

const PRE_CACHE = [
  './index.html',
  './login.html',
  './admin/index.html',
  './dashboard.html',
  './manifest.json',
  './css/custom.css',
  './js/dist/crypto.min.js?v=20261204_v31',
  './js/dist/data.min.js?v=20261204_v31',
  './js/dist/auth.min.js?v=20261204_v31',
  './js/dist/app.min.js?v=20261204_v31',
  './js/dist/reports.min.js?v=20261204_v31',
  './js/dist/firebase-config.min.js?v=20261204_v31',
  './assets/images/bursariq-logo.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(PRE_CACHE.map(u => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(request)
      .then(response => {
        if (response && response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, clone));
        }
        return response;
      })
      .catch(() => caches.match(request).then(r => r || caches.match(OFFLINE_URL)))
  );
});
