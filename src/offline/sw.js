// Guarda la aplicación para usarla sin conexión. `tools/offline.ts` reemplaza FILES en cada build.
/** Ruta y huella de cada archivo: solo se vuelve a bajar lo que cambió. */
const FILES = new Map(__FILES__);
const CACHE = 'gp-reader';
const NAVIGATION_TIMEOUT = 3000;

const urlOf = (path) => new URL(path, self.registration.scope).href;
const keyOf = (path) => `${urlOf(path)}?rev=${FILES.get(path)}`;

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.all(
        [...FILES.keys()].map(async (path) => {
          if (await cache.match(keyOf(path))) return;
          const response = await fetch(urlOf(path), { cache: 'no-cache' });
          if (!response.ok) throw new Error(`${path}: ${response.status}`);
          await cache.put(keyOf(path), response);
        }),
      );
    })(),
  );
});

// Una versión nueva espera a que se cierren las pestañas: así ninguna se queda sin sus archivos.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const current = new Set([...FILES.keys()].map(keyOf));
      const stale = (await cache.keys()).filter((request) => !current.has(request.url));
      await Promise.all(stale.map((request) => cache.delete(request)));
      await self.clients.claim();
    })(),
  );
});

const cached = async (path) => (await caches.open(CACHE)).match(keyOf(path));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = request.url.split(/[?#]/)[0];
  const { scope } = self.registration;
  if (request.method !== 'GET' || !url.startsWith(scope)) return;
  const path = url.slice(scope.length);
  if (!FILES.has(path)) return;
  event.respondWith(
    (async () => {
      if (request.mode !== 'navigate') return (await cached(path)) ?? fetch(request);
      // La página se pide a la red para recibir las versiones nuevas; sin red, la guardada.
      try {
        return await fetch(url, { signal: AbortSignal.timeout(NAVIGATION_TIMEOUT) });
      } catch {
        return (await cached(path)) ?? Response.error();
      }
    })(),
  );
});
