/* Accueil hors ligne. Le client conserve seulement les éditions météo qu'il a pu valider. */
const SHELL_CACHE = 'houlalah-shell-v2';
const WEATHER_CACHE = 'houlalah-weather-v1';
const CDN = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];
const SHELL = ['./', 'brand/symbol.svg', 'brand/wordmark.svg', 'brand/favicon.svg'];
const WEATHER = ['data/home-index.json', 'data/forecast.json'].map(path => new URL(path, self.registration.scope).href);

async function attempt(action) {
  try { return await action(); } catch { return null; }
}

self.addEventListener('install', event => {
  event.waitUntil(attempt(() => caches.open(SHELL_CACHE)
    .then(cache => Promise.allSettled(SHELL.map(url => cache.add(url))))
  ).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Conserver le dernier détail téléchargé avant la mise à jour de la PWA.
    const request = WEATHER[1];
    if (self.navigator.locks) {
      await attempt(() => self.navigator.locks.request(request, async () => {
        if (!await caches.has('houlalah-v1')) return;
        const current = await caches.open(WEATHER_CACHE);
        const legacy = await caches.open('houlalah-v1');
        const previous = await legacy.match(request);
        if (previous?.ok && !await current.match(request)) {
          await current.put(request, new Response(previous.body, {
            headers: { 'Content-Type': 'application/json', 'X-Houlalah-Cache': '1' },
          }));
        }
        await caches.delete('houlalah-v1');
      }));
    }
    await self.clients.claim();
  })());
});

async function networkFirst(request, cacheName, weather, keepAlive) {
  const cache = await attempt(() => caches.open(cacheName));
  const saved = weather ? await attempt(() => cache?.match(request)) : null;
  const etag = saved?.headers.get('ETag');
  const headers = new Headers(request.headers);
  const clientFallback = headers.has('X-Houlalah-Weather-Client');
  headers.delete('X-Houlalah-Weather-Client');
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
    if (!weather && cache && response.ok && !response.redirected) keepAlive(attempt(() => cache.put(request, response.clone())));
    return response;
  } catch (error) {
    // Servir aussi les onglets ouverts avant la mise à jour. Le nouveau client
    // arbitre lui-même entre les deux fichiers météo.
    if (weather) return (!clientFallback && saved) || new Response(null, { status: 503 });
    const hit = await attempt(() => cache?.match(request));
    if (hit) return hit;
    if (request.mode === 'navigate') {
      const shell = await attempt(() => cache?.match('./'));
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
    const cache = attempt(() => caches.open(SHELL_CACHE));
    const network = cache.then(async store => {
      const response = await fetch(request);
      if (store && (response.ok || response.type === 'opaque')) await attempt(() => store.put(request, response.clone()));
      return response;
    });
    event.waitUntil(network.catch(() => {}));
    event.respondWith(cache.then(async store => (await attempt(() => store?.match(request))) || network));
  }
});
