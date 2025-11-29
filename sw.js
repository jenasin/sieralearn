/**
 * SieraLingo - Service Worker
 * Handles offline caching for the PWA
 */

const CACHE_NAME = 'sieralingo-v1';
const STATIC_CACHE = 'sieralingo-static-v1';
const MODEL_CACHE = 'sieralingo-models-v1';

// Static assets to cache
const STATIC_ASSETS = [
  './',
  './index.html',
  './assessment.html',
  './lesson.html',
  './settings.html',
  './app.js',
  './db.js',
  './assessment.js',
  './lesson.js',
  './settings.js',
  './css/style.css',
  './manifest.json'
];

// External resources to cache
const EXTERNAL_ASSETS = [
  'https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.73/lib/index.min.js'
];

// Model files (will be cached when first loaded)
const MODEL_PATTERNS = [
  /\.gguf$/,
  /\.wasm$/,
  /mlc-llm/,
  /web-llm/
];

/**
 * Install event - cache static assets
 */
self.addEventListener('install', (event) => {
  console.log('[SW] Installing service worker...');

  event.waitUntil(
    Promise.all([
      // Cache static assets
      caches.open(STATIC_CACHE).then((cache) => {
        console.log('[SW] Caching static assets');
        return cache.addAll(STATIC_ASSETS);
      }),
      // Cache external assets
      caches.open(STATIC_CACHE).then((cache) => {
        console.log('[SW] Caching external assets');
        return Promise.all(
          EXTERNAL_ASSETS.map((url) => {
            return fetch(url, { mode: 'cors' })
              .then((response) => {
                if (response.ok) {
                  return cache.put(url, response);
                }
              })
              .catch((err) => {
                console.warn('[SW] Failed to cache:', url, err);
              });
          })
        );
      })
    ]).then(() => {
      console.log('[SW] Installation complete');
      // Activate immediately
      return self.skipWaiting();
    })
  );
});

/**
 * Activate event - clean up old caches
 */
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating service worker...');

  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          // Delete old caches that don't match current version
          if (
            cacheName !== STATIC_CACHE &&
            cacheName !== MODEL_CACHE &&
            cacheName !== CACHE_NAME
          ) {
            console.log('[SW] Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      console.log('[SW] Activation complete');
      // Take control of all clients immediately
      return self.clients.claim();
    })
  );
});

/**
 * Fetch event - serve from cache or network
 */
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Check if this is a model file
  const isModelFile = MODEL_PATTERNS.some((pattern) => pattern.test(url.pathname));

  if (isModelFile) {
    // Handle model files with cache-first strategy
    event.respondWith(handleModelRequest(event.request));
  } else if (event.request.method === 'GET') {
    // Handle other GET requests with stale-while-revalidate
    event.respondWith(handleStaticRequest(event.request));
  }
});

/**
 * Handle static asset requests (stale-while-revalidate)
 */
async function handleStaticRequest(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cachedResponse = await cache.match(request);

  // Return cached version immediately if available
  const fetchPromise = fetch(request)
    .then((networkResponse) => {
      // Update cache with fresh response
      if (networkResponse.ok) {
        cache.put(request, networkResponse.clone());
      }
      return networkResponse;
    })
    .catch(() => {
      // Network failed, rely on cache
      return cachedResponse;
    });

  return cachedResponse || fetchPromise;
}

/**
 * Handle model file requests (cache-first, store indefinitely)
 */
async function handleModelRequest(request) {
  const cache = await caches.open(MODEL_CACHE);
  const cachedResponse = await cache.match(request);

  if (cachedResponse) {
    console.log('[SW] Serving model from cache:', request.url);
    return cachedResponse;
  }

  console.log('[SW] Fetching model from network:', request.url);

  try {
    const networkResponse = await fetch(request);

    if (networkResponse.ok) {
      // Clone the response before caching (can only read body once)
      cache.put(request, networkResponse.clone());
      console.log('[SW] Model cached:', request.url);
    }

    return networkResponse;

  } catch (error) {
    console.error('[SW] Failed to fetch model:', request.url, error);
    throw error;
  }
}

/**
 * Handle messages from the main thread
 */
self.addEventListener('message', (event) => {
  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }

  if (event.data.type === 'CACHE_MODEL') {
    // Manually cache a model file
    const modelUrl = event.data.url;
    caches.open(MODEL_CACHE).then((cache) => {
      fetch(modelUrl)
        .then((response) => {
          if (response.ok) {
            cache.put(modelUrl, response);
            console.log('[SW] Model manually cached:', modelUrl);
          }
        })
        .catch((err) => {
          console.error('[SW] Failed to cache model:', modelUrl, err);
        });
    });
  }

  if (event.data.type === 'CLEAR_MODEL_CACHE') {
    caches.delete(MODEL_CACHE).then(() => {
      console.log('[SW] Model cache cleared');
    });
  }

  if (event.data.type === 'GET_CACHE_SIZE') {
    getCacheSize().then((size) => {
      event.ports[0].postMessage({ size });
    });
  }
});

/**
 * Get total cache size (approximate)
 */
async function getCacheSize() {
  const cacheNames = await caches.keys();
  let totalSize = 0;

  for (const cacheName of cacheNames) {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();

    for (const request of keys) {
      const response = await cache.match(request);
      if (response) {
        const blob = await response.clone().blob();
        totalSize += blob.size;
      }
    }
  }

  return totalSize;
}

/**
 * Background sync for offline actions
 */
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-progress') {
    event.waitUntil(syncProgress());
  }
});

/**
 * Sync user progress (placeholder for future use)
 */
async function syncProgress() {
  console.log('[SW] Syncing progress...');
  // This could sync to a server if one exists
  // For now, all data is local only
}

console.log('[SW] Service worker loaded');
