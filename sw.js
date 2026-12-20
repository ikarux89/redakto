/* Redakto Offline Service Worker — generated automatically on build */
const CACHE_NAME = "redakto-offline-83c6e1800c";
const FONT_CACHE = 'redakto-fonts-v1';
const PRECACHE_URLS = [
  "/",
  "/assets/index-CkWumAl5.js",
  "/assets/index-SBFrCsLk.css",
  "/assets/jszip-Cbt9bDaZ.js",
  "/assets/pdf.worker.min-yatZIOMy.mjs",
  "/assets/pdfjs-CzO7SjOg.js",
  "/assets/pdflib-DbMxGls0.js",
  "/auto-redact-pii-pdf/",
  "/batch-redact-pdfs/",
  "/blur-sensitive-info-image/",
  "/downloads/",
  "/es/",
  "/es/anonimizar-contratos-rgpd/",
  "/es/borrar-metadatos-pdf/",
  "/es/censurar-extracto-bancario/",
  "/es/censurar-pdf-sin-subir/",
  "/es/marca-de-agua-dni/",
  "/es/ocultar-datos-nomina/",
  "/es/pixelar-imagen-online/",
  "/es/proteger-dni-online/",
  "/es/tachar-datos-personales-pdf/",
  "/favicon.svg",
  "/icons/apple-touch-icon.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/index.html",
  "/manifest.webmanifest",
  "/redact-bank-statement/",
  "/redact-id-passport/",
  "/redact-legal-contracts/",
  "/redact-payslip-salary/",
  "/redact-pdf-offline/",
  "/remove-pdf-metadata/"
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        cache.addAll(
          PRECACHE_URLS.map((url) => new Request(url, { cache: 'reload' }))
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('redakto-') && k !== CACHE_NAME && k !== FONT_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Never intercept API calls
  if (url.pathname.startsWith('/api/')) return;

  // Stale-while-revalidate caching for Google Fonts so typography also works offline
  if (url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com') {
    event.respondWith(
      caches.open(FONT_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((res) => {
            if (res && res.ok) cache.put(request, res.clone());
            return res;
          })
          .catch(() => null);
        return cached || (await networkPromise) || new Response('', { status: 504 });
      })
    );
    return;
  }

  // Ignore other cross-origin requests (Gumroad, Cloudflare Insights, Web3Forms, etc.)
  if (url.origin !== self.location.origin) return;

  // Navigation requests: network-first with instant offline cache fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok && !response.redirected) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_NAME);
          const direct = await cache.match(request, { ignoreSearch: true, ignoreVary: true });
          if (direct) return direct;
          const trailing = url.pathname.endsWith('/') ? url.pathname : url.pathname + '/';
          const withSlash = await cache.match(trailing, { ignoreSearch: true, ignoreVary: true });
          if (withSlash) return withSlash;
          return (
            (await cache.match('/index.html', { ignoreVary: true })) ||
            (await cache.match('/', { ignoreVary: true }))
          );
        })
    );
    return;
  }

  // Hashed Vite assets: cache-first (immutable; ignoreVary so crossorigin module/css requests match precache)
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request, { ignoreVary: true });
        if (cached) return cached;
        const response = await fetch(request);
        if (response && response.ok) {
          cache.put(request, response.clone());
        }
        return response;
      })
    );
    return;
  }

  // Other same-origin static files: stale-while-revalidate
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(request, { ignoreSearch: true, ignoreVary: true });
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.ok && !response.redirected) {
            cache.put(request, response.clone());
          }
          return response;
        })
        .catch(() => null);
      return cached || (await networkFetch) || new Response('Offline', { status: 503 });
    })
  );
});
