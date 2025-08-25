const CACHE_VERSION = 'v1.0.0';
const STATIC_CACHE = `novatrade-static-${CACHE_VERSION}`;
const RUNTIME_CACHE = `novatrade-runtime-${CACHE_VERSION}`;

const PRECACHE_URLS = [
    '/',
    '/index.html',
    '/services.html',
    '/about.html',
    '/contact.html',
    '/assets/css/styles.css',
    '/assets/js/main.js',
    '/assets/images/placeholder.svg'
];

self.addEventListener('install', (event) => {
    event.waitUntil((async () => {
        const cache = await caches.open(STATIC_CACHE);
        await cache.addAll(PRECACHE_URLS);
        self.skipWaiting();
    })());
});

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => {
            if (![STATIC_CACHE, RUNTIME_CACHE].includes(key)) {
                return caches.delete(key);
            }
        }));
        self.clients.claim();
    })());
});

// Helper: return placeholder for images if offline or failed
async function imageFallbackResponse() {
    const cache = await caches.open(STATIC_CACHE);
    const fallback = await cache.match('/assets/images/placeholder.svg');
    if (fallback) return fallback;
    return new Response('', { status: 404 });
}

self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);

    // Only handle GET
    if (request.method !== 'GET') return;

    // Images: Cache First with fallback
    if (request.destination === 'image') {
        event.respondWith((async () => {
            const cache = await caches.open(RUNTIME_CACHE);
            const cached = await cache.match(request);
            if (cached) return cached;
            try {
                const response = await fetch(request, { cache: 'no-store' });
                if (response && response.ok) cache.put(request, response.clone());
                return response;
            } catch (e) {
                return imageFallbackResponse();
            }
        })());
        return;
    }

    // HTML/CSS/JS: Stale-While-Revalidate
    if (['document', 'script', 'style'].includes(request.destination)) {
        event.respondWith((async () => {
            const cache = await caches.open(STATIC_CACHE);
            const cached = await cache.match(request);
            const networkFetch = fetch(request).then((resp) => {
                if (resp && resp.ok) cache.put(request, resp.clone());
                return resp;
            }).catch(() => cached);
            return cached || networkFetch;
        })());
        return;
    }
});

