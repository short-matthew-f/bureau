const release = '5.5.0'
const version = 'bureau-v' + release
const paths = [
  './',
  'index.html',
  'play.js',
  'crates.js',
  'docks.js',
  'random.js',
  'mail.js',
  'puzzles.js',
  'routes.js',
  'selection.js',
  'sorting.js',
  'touch.js',
  ...Array.from({ length: 16 }, (_, i) => 'art/cases/p' + i + '.webp'),
  ...Array.from({ length: 12 }, (_, i) => 'art/cases/s' + i + '.webp'),
  'icons.js',
  'app.js',
  'director.js',
  'assignments.js',
  'orders.js',
  'personnel.js',
  'records.js',
  'vault.js',
  'records.css',
  'motion.js',
  'feedback.js',
  'scenes.js',
  'updates.js',
  'sim.js',
  'service.js',
  'service-desk.js',
  'paperwork.js',
  'exhibits.js',
  'rail.js',
  'precedents.js',
  'casebook.js',
  'view.js',
  'cases.js',
  'campaign.js',
  'lessons.js',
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
async function install() {
  // An interrupted deployment must leave the current offline release usable.
  const existing = await caches.has(version)
  const cache = await caches.open(version)
  try {
    await cache.addAll(paths.map((path) => new Request(path, { cache: 'reload' })))
    const page = await cache.match('./')
    if (!(await page.text()).includes('name="bureau-version" content="' + release + '"'))
      throw Error('Incomplete release')
  } catch (error) {
    if (!existing) await caches.delete(version)
    throw error
  }
  await self.skipWaiting()
}
self.addEventListener('install', (e) => e.waitUntil(install()))

async function activate() {
  const old = (await caches.keys()).filter((k) => k.startsWith('bureau-v') && k !== version)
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
  if (e.data === 'bureau-version') e.source?.postMessage({ type: 'bureau-version', release })
})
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
