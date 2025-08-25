document.addEventListener('DOMContentLoaded', () => {
    // Lazy-load images with IntersectionObserver and graceful fallback
    const placeholderSrc = 'assets/images/placeholder.svg';
    const images = document.querySelectorAll('img[data-src], img[loading="lazy"]');

    const loadImage = (img) => {
        const source = img.getAttribute('data-src') || img.getAttribute('src');
        if (!source) return;
        if (img.dataset.src) {
            img.src = img.dataset.src;
            img.removeAttribute('data-src');
        }
    };

    const onLoad = (img) => {
        img.classList.add('loaded');
    };

    const onError = (img) => {
        if (img.src.endsWith('placeholder.svg')) return;
        img.src = placeholderSrc;
        img.classList.add('loaded');
    };

    if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries, observer) => {
            for (const entry of entries) {
                if (entry.isIntersecting) {
                    const img = entry.target;
                    loadImage(img);
                    observer.unobserve(img);
                }
            }
        }, { rootMargin: '200px 0px 200px 0px', threshold: 0.01 });

        images.forEach(img => io.observe(img));
    } else {
        // Fallback: load immediately
        images.forEach(loadImage);
    }

    images.forEach(img => {
        img.addEventListener('load', () => onLoad(img));
        img.addEventListener('error', () => onError(img));
        // If already cached
        if (img.complete && img.naturalWidth > 0) {
            onLoad(img);
        }
    });

    // Simple mobile menu toggle if present
    const menuToggle = document.querySelector('[data-menu-toggle]');
    const menu = document.querySelector('[data-menu]');
    if (menuToggle && menu) {
        menuToggle.addEventListener('click', () => {
            const isOpen = menu.getAttribute('data-open') === 'true';
            menu.setAttribute('data-open', String(!isOpen));
            menu.style.display = isOpen ? 'none' : 'flex';
        });
    }
});

// Service Worker registration
if ('serviceWorker' in navigator) {
    window.addEventListener('load', async () => {
        try {
            await navigator.serviceWorker.register('sw.js');
        } catch (err) {
            // No-op; SW not critical for functionality
        }
    });
}
