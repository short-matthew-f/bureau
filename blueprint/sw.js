const release = '6.0-preview.4'
const prefix = 'bureau-blueprint-'
const cacheName = prefix + release
const paths = [
  './',
  'index.html',
  'manifest.webmanifest',
  'desk.css',
  'desk.js',
  'drafts.js',
  'map.js',
  'model.js',
  'career.js',
  'museum.js',
  'charter.js',
  'charter.css',
  'district.js',
  'records.js',
  'property.js',
  'departments.js',
  ...[
    'assignments',
    'campaign',
    'cases',
    'crates',
    'director',
    'docks',
    'feedback',
    'icons',
    'lessons',
    'mail',
    'motion',
    'orders',
    'paperwork',
    'personnel',
    'play',
    'precedents',
    'puzzles',
    'rail',
    'random',
    'routes',
    'scenes',
    'selection',
    'service',
    'sim',
    'sorting',
    'touch',
    'ui',
  ].map((n) => '../' + n + '.js'),
  '../styles.css',
  '../games.css',
  '../brand.svg',
  '../icon-192.png',
  '../icon-512.png',
  '../fonts/cond.woff2',
  '../fonts/dm.woff2',
  '../fonts/mono.woff2',
  ...Array.from({ length: 16 }, (_, i) => '../art/cases/p' + i + '.webp'),
  ...Array.from({ length: 12 }, (_, i) => '../art/cases/s' + i + '.webp'),
]
self.addEventListener('install', (e) =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName)
      await cache.addAll(paths.map((p) => new Request(p, { cache: 'reload' })))
      const page = await cache.match('./')
      if (!(await page.text()).includes('name="bureau-version" content="' + release + '"'))
        throw Error('Deployment still in progress')
      await self.skipWaiting()
    })(),
  ),
)
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('message', (e) => {
  if (e.data === 'version') e.source?.postMessage({ blueprint: release })
})
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return
  e.respondWith(
    caches
      .open(cacheName)
      .then(
        async (cache) => (await cache.match(e.request, { ignoreSearch: true })) || fetch(e.request),
      ),
  )
})
