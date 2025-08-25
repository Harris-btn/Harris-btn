/* Simple, robust caching for a fast site with reliable images */
const VERSION = 'v1';
const STATIC_CACHE = `static-${VERSION}`;

const CORE_ASSETS = [
    './',
    './index.html',
    './styles/main.css',
    './scripts/main.js',
    './assets/images/placeholder.svg'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(STATIC_CACHE)
            .then((cache) => cache.addAll(CORE_ASSETS))
            .then(() => self.skipWaiting())
            .catch(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) => Promise.all(
            keys.filter((k) => k !== STATIC_CACHE).map((k) => caches.delete(k))
        )).then(() => self.clients.claim())
    );
});

function cacheFirst(request) {
    return caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
            const copy = response.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
            return response;
        });
    }).catch(() => caches.match('./assets/images/placeholder.svg'));
}

function networkFirst(request) {
    return fetch(request).then((response) => {
        const copy = response.clone();
        caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
        return response;
    }).catch(() => caches.match(request));
}

function staleWhileRevalidate(request) {
    return caches.match(request).then((cached) => {
        const fetchPromise = fetch(request).then((response) => {
            const copy = response.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
            return response;
        }).catch(() => cached);
        return cached || fetchPromise;
    });
}

self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);

    if (request.method !== 'GET') return;

    // Images: cache-first with placeholder fallback
    if (request.destination === 'image' || url.pathname.includes('/assets/images/')) {
        event.respondWith(cacheFirst(request));
        return;
    }

    // Navigation (HTML): network-first for fresh content, then cache
    if (request.mode === 'navigate') {
        event.respondWith(networkFirst(request));
        return;
    }

    // CSS/JS and others: stale-while-revalidate
    if (request.destination === 'style' || request.destination === 'script') {
        event.respondWith(staleWhileRevalidate(request));
        return;
    }
});
