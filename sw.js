const version = 'bureau-v1.0.1'
const paths = [
  './',
  'index.html',
  'play.js',
  'icons.js',
  'app.js',
  'sim.js',
  'view.js',
  'cases.js',
  'ui.js',
  'styles.css',
  'games.css',
  'brand.svg',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
  'fonts/cond.woff2',
  'fonts/dm.woff2',
  'fonts/mono.woff2',
  ...Array.from({ length: 8 }, (_, i) => 'art/post' + i + '.webp'),
]
self.addEventListener('install', (e) =>
  e.waitUntil(caches.open(version).then((c) => c.addAll(paths))),
)
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith('bureau-v') && key !== version) await caches.delete(key)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return
  e.respondWith(
    caches
      .open(version)
      .then(
        async (cache) => (await cache.match(e.request, { ignoreSearch: true })) || fetch(e.request),
      ),
  )
})
