// Register Service Worker for caching and offline support
(function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', function () {
            navigator.serviceWorker.register('sw.js').catch(function (err) {
                console.warn('SW registration failed', err);
            });
        });
    }
})();

// Add robust image fallback
(function imageFallback() {
    var fallbackSrc = 'assets/images/placeholder.svg';
    function applyFallback(img) {
        if (!img) return;
        if (img.dataset.fallbackApplied) return;
        img.dataset.fallbackApplied = 'true';
        img.addEventListener('error', function () {
            if (img.src.indexOf(fallbackSrc) === -1) {
                img.src = fallbackSrc;
            }
        }, { once: true });
    }
    document.addEventListener('DOMContentLoaded', function () {
        var images = document.querySelectorAll('img');
        images.forEach(applyFallback);
        // Observe future images
        var observer = new MutationObserver(function (mutations) {
            mutations.forEach(function (mutation) {
                mutation.addedNodes.forEach(function (node) {
                    if (node.tagName === 'IMG') applyFallback(node);
                    if (node.querySelectorAll) node.querySelectorAll('img').forEach(applyFallback);
                });
            });
        });
        observer.observe(document.documentElement, { childList: true, subtree: true });
    });
})();

// Hint: ensure all non-critical images use lazy-loading
(function enforceLazyLoading() {
    document.addEventListener('DOMContentLoaded', function () {
        document.querySelectorAll('img:not([loading])').forEach(function (img) {
            img.loading = 'lazy';
            img.decoding = 'async';
        });
    });
})();
