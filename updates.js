export const release = document.querySelector('meta[name="bureau-version"]').content

// A check never blocks first paint, offline work, or an active game.
export function watchUpdates(canReload, beforeReload, notify) {
  const sw = navigator.serviceWorker
  if (!sw) return () => {}
  let next,
    changing = false,
    checking
  const guard = 'bureau.applied'
  function apply() {
    if (!next || changing || document.hidden || !canReload()) return
    // If an inconsistent proxy serves old HTML after a swap, don't loop.
    try {
      if (sessionStorage.getItem(guard) === next) return
      sessionStorage.setItem(guard, next)
    } catch {}
    changing = true
    if (beforeReload() === false) {
      changing = false
      try {
        sessionStorage.removeItem(guard)
      } catch {}
      return
    }
    location.reload()
  }
  function identify() {
    sw.controller?.postMessage('bureau-version')
  }
  sw.addEventListener('controllerchange', identify)
  sw.addEventListener('message', (event) => {
    if (event.source !== sw.controller || event.data?.type !== 'bureau-version') return
    if (event.data.release === release) {
      next = null
      try {
        sessionStorage.removeItem(guard)
      } catch {}
      return
    }
    next = event.data.release
    apply()
  })
  async function check() {
    if (document.hidden || checking || changing) return
    identify()
    if (!navigator.onLine) return
    checking = true
    try {
      const reg = await sw.register(new URL('sw.js', location.href), { updateViaCache: 'none' })
      if (reg.active && !reg.installing) await reg.update()
    } catch {
      if (!sw.controller) notify('Offline cache unavailable. Will retry when connected.')
    } finally {
      checking = false
    }
  }
  check()
  window.addEventListener('online', check)
  document.addEventListener('visibilitychange', check)
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) check()
  })
  return apply
}
