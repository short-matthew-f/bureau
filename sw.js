const release = '7.1.1'
// The previous standalone blueprint installation keeps its existing scope and identity.
const alias = self.location.pathname.endsWith('/blueprint/sw.js')
const prefix = alias ? 'bureau-blueprint-' : 'bureau-v'
const version = prefix + release
const root = new URL(alias ? '../' : './', self.location.href)
const assets = [
  'blueprint/desk.css',
  'blueprint/charter.css',
  ...[
    'desk',
    'notices',
    'patents',
    'engineering',
    'upgrade-labels',
    'frontier',
    'headquarters',
    'drafts',
    'map',
    'model',
    'career',
    'museum',
    'charter',
    'district',
    'records',
    'property',
    'departments',
  ].map((name) => 'blueprint/' + name + '.js'),
  ...[
    'assignments',
    'campaign',
    'updates',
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
    'matter',
    'demolition',
    'ballistics',
    'selection',
    'service',
    'sim',
    'sorting',
    'touch',
    'ui',
  ].map((n) => n + '.js'),
  'styles.css',
  'games.css',
  'brand.svg',
  'icon-192.png',
  'icon-512.png',
  'fonts/cond.woff2',
  'fonts/dm.woff2',
  'fonts/mono.woff2',
  ...Array.from({ length: 16 }, (_, i) => 'art/cases/p' + i + '.webp'),
  ...Array.from({ length: 12 }, (_, i) => 'art/cases/s' + i + '.webp'),
]
const paths = [
  './',
  'index.html',
  'manifest.webmanifest',
  ...assets.map((path) => new URL(path, root).href),
]
async function install() {
  // An interrupted deployment must leave the current offline release usable.
  const existing = await caches.has(version)
  const cache = await caches.open(version)
  try {
    await cache.addAll(paths.map((path) => new Request(path, { cache: 'reload' })))
    for (const path of ['./', 'index.html']) {
      const page = await cache.match(path)
      if (!(await page.text()).includes('name="bureau-version" content="' + release + '"'))
        throw Error('Incomplete release')
    }
  } catch (error) {
    if (!existing) await caches.delete(version)
    throw error
  }
  await self.skipWaiting()
}
self.addEventListener('install', (e) => e.waitUntil(install()))

async function activate() {
  const old = (await caches.keys()).filter((k) => k.startsWith(prefix) && k !== version)
  // Versions through 2.0 had no controller-change listener. Replace the old
  // visible document once on migration. Newer clients choose a safe moment.
  const legacy = old.some((key) => /^bureau-v(1\.|2\.0\.)/.test(key))
  const windows = legacy
    ? await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    : []
  await self.clients.claim()
  await Promise.all(old.map((k) => caches.delete(k)))
  for (const client of windows) {
    if (
      client.url.startsWith(self.registration.scope) &&
      client.visibilityState === 'visible' &&
      client.frameType === 'top-level'
    ) {
      // Navigation can complete only after activation finishes.
      client.navigate(client.url).catch(() => {})
    }
  }
}
self.addEventListener('activate', (e) => e.waitUntil(activate()))
self.addEventListener('message', (e) => {
  if (alias && e.data === 'version') e.source?.postMessage({ blueprint: release })
  if (e.data === 'bureau-version') e.source?.postMessage({ type: 'bureau-version', release })
})
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(root.href)) return
  e.respondWith(
    caches
      .open(version)
      .then(
        async (cache) => (await cache.match(e.request, { ignoreSearch: true })) || fetch(e.request),
      ),
  )
})
