// Build replaces both constants. A waiting worker activates after the last old tab closes.
const CACHE = 'oxidise-__VERSION__',
  FILES = /*PRECACHE*/ [];
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))),
  ),
);
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k.startsWith('oxidise-') && k !== CACHE).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener('fetch', (e) => {
  const r = e.request,
    url = new URL(r.url);
  if (r.method !== 'GET' || url.origin !== location.origin) return;
  const shell = r.mode === 'navigate' && (url.pathname === '/' || url.pathname === '/index.html');
  e.respondWith(caches.open(CACHE).then(async (c) => (await c.match(shell ? '/' : r)) || fetch(r)));
});
