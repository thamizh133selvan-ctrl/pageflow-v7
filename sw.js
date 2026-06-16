// PageFlow Service Worker - v2.0
// Network-first for app files, cache-first for CDN assets only

const CACHE_NAME = 'pageflow-v5';

// Only cache heavy external CDN assets — NOT our own app files
const CDN_ASSETS = [
    'https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
    'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf_viewer.min.css'
];

// These are OUR app files — always fetch fresh from network, never cache
const NEVER_CACHE = [
    '/app.js',
    '/index.html',
    '/style.css',
    '/sw.js'
];

// Install event: only pre-cache external CDN assets
self.addEventListener('install', (event) => {
    console.log('[SW] Installing PageFlow Service Worker v2.0...');
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return Promise.allSettled(
                CDN_ASSETS.map(url => cache.add(url).catch(e => console.warn('[SW] Failed to cache:', url, e)))
            );
        }).then(() => {
            console.log('[SW] CDN assets cached!');
            return self.skipWaiting(); // Activate immediately without waiting
        })
    );
});

// Activate event: wipe ALL old caches and take control immediately
self.addEventListener('activate', (event) => {
    console.log('[SW] Activating v2.0...');
    event.waitUntil(
        caches.keys().then((keys) => {
            return Promise.all(keys.map(k => caches.delete(k))); // Delete ALL caches
        }).then(() => self.clients.claim()) // Take control of all open tabs
    );
});

// Fetch event
self.addEventListener('fetch', (event) => {
    const url = event.request.url;
    const pathname = new URL(url).pathname;

    // Always bypass cache for: API calls, Firebase, and our own app files
    if (
        url.includes('firebaseapp.com') ||
        url.includes('googleapis.com/identitytoolkit') ||
        url.includes('firestore.googleapis.com') ||
        url.includes('securetoken.googleapis.com') ||
        url.includes('api.groq.com') ||
        url.includes('api.sambanova.ai') ||
        url.includes('generativelanguage.googleapis.com') ||
        NEVER_CACHE.some(p => pathname.startsWith(p.replace(/\?.*/, '')))
    ) {
        // Network only — fetch fresh every time
        return;
    }

    // Cache-first for CDN assets only
    event.respondWith(
        caches.match(event.request).then((cached) => {
            if (cached) return cached;
            return fetch(event.request).then((response) => {
                if (response && response.status === 200 && event.request.method === 'GET') {
                    const clone = response.clone();
                    caches.open(CACHE_NAME).then(c => c.put(event.request, clone));
                }
                return response;
            }).catch(() => {
                if (event.request.destination === 'document') {
                    return fetch('/index.html'); // Always fetch fresh, not from cache
                }
            });
        })
    );
});
