/* Accueil hors ligne. Le client conserve seulement les éditions météo qu'il a pu valider. */
const SHELL_CACHE = 'houlalah-shell-v2';
const WEATHER_CACHE = 'houlalah-weather-v1';
const CDN = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];
const SHELL = ['./', 'brand/symbol.svg', 'brand/wordmark.svg', 'brand/favicon.svg'];
const WEATHER = ['data/home-index.json', 'data/forecast.json'].map(path => new URL(path, self.registration.scope).href);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(SHELL_CACHE)
    .then(cache => Promise.allSettled(SHELL.map(url => cache.add(url))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Conserver le dernier détail téléchargé avant la mise à jour de la PWA.
    const keys = await caches.keys();
    if (keys.includes('houlalah-v1')) {
      const current = await caches.open(WEATHER_CACHE);
      const legacy = await caches.open('houlalah-v1');
      const request = WEATHER[1];
      const previous = await legacy.match(request);
      if (previous?.ok && !await current.match(request)) {
        await current.put(request, new Response(previous.body, {
          headers: { 'Content-Type': 'application/json', 'X-Houlalah-Cache': '1' },
        }));
      }
    }
    await Promise.all(keys.filter(key => key.startsWith('houlalah-') && key !== SHELL_CACHE && key !== WEATHER_CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function networkFirst(request, cacheName, weather, keepAlive) {
  const cache = await caches.open(cacheName);
  const saved = weather ? await cache.match(request) : null;
  const etag = saved?.headers.get('ETag');
  const headers = new Headers(request.headers);
  if (etag) headers.set('If-None-Match', etag);
  const controller = new AbortController();
  // Le délai couvre l'obtention de la réponse, comme dans la version précédente.
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch(request, { headers, cache: etag ? 'no-store' : request.cache, signal: controller.signal });
    clearTimeout(timer);
    if (response.status === 304 && saved) {
      const validated = new Headers(saved.headers);
      validated.delete('X-Houlalah-Cache');
      return new Response(saved.body, { headers: validated });
    }
    if (response.status >= 500) throw new Error('Serveur indisponible');
    if (!weather && response.ok && !response.redirected) keepAlive(cache.put(request, response.clone()).catch(() => {}));
    return response;
  } catch (error) {
    const hit = saved || await cache.match(request);
    if (hit) return hit;
    if (request.mode === 'navigate') {
      const shell = await cache.match('./');
      if (shell) return shell;
    }
    throw error;
  } finally { clearTimeout(timer); }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin === self.location.origin) {
    const weather = WEATHER.includes(url.href);
    event.respondWith(networkFirst(request, weather ? WEATHER_CACHE : SHELL_CACHE, weather, work => event.waitUntil(work)));
  } else if (CDN.includes(url.hostname)) {
    const cache = caches.open(SHELL_CACHE);
    const network = cache.then(async store => {
      const response = await fetch(request);
      if (response.ok || response.type === 'opaque') await store.put(request, response.clone()).catch(() => {});
      return response;
    });
    event.waitUntil(network.catch(() => {}));
    event.respondWith(cache.then(async store => (await store.match(request)) || network));
  }
});
