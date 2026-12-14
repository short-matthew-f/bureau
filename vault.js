import { btn, fmt, icon } from './ui.js'
import { posts } from './sim.js'
const prefix = 'bureau.save.1.'
const labels = [
  'Before retirement',
  'Before restore',
  'Rolling copy',
  'Rolling copy',
  'Rolling copy',
  'Before 5.2',
]
const slot = (i) =>
  prefix + ['retirement', 'undo', 'roll0', 'roll1', 'roll2', 'before-personnel'][i]
const get = (i) => localStorage.getItem(slot(i))
export function checkpoint(i, s) {
  try {
    localStorage.setItem(slot(i), JSON.stringify(s))
    return true
  } catch {
    return false
  }
}
let nextCopy = 0,
  handle,
  base,
  writing = false,
  nextSync = 0
export function roll(s) {
  if (s.at < nextCopy) return
  const times = [2, 3, 4].map((i) => {
    try {
      return JSON.parse(get(i))?.at || 0
    } catch {
      return 0
    }
  })
  nextCopy = Math.max(...times) + 1800000
  if (s.at >= nextCopy || !times.some(Boolean)) {
    if (!checkpoint(2 + times.indexOf(Math.min(...times)), s)) {
      nextCopy = s.at + 60000
      return false
    }
    nextCopy = s.at + 1800000
  }
  return true
}
const summary = (s) =>
  `Career ${s.careers + 1} · ${posts[s.post][0]}<br>${fmt(Math.floor(s.lifetime))} returns · ${new Date(s.at).toLocaleString()}`
export function latest(validate) {
  let best = null
  for (let i = 0; i < labels.length; i++) {
    try {
      const raw = get(i)
      if (!raw) continue
      const d = validate(raw)
      if (!best || d.at > best.at) best = d
    } catch {}
  }
  return best
}
export function show(s, validate, dialog) {
  const rows = []
  for (let i = 0; i < labels.length; i++) {
    try {
      const raw = get(i)
      if (raw) {
        const d = validate(raw)
        rows.push([
          d.at,
          btn(
            'snapshot-' + i,
            `<span><b>${labels[i]}</b><small>${summary(d)}</small></span>${icon('rotate-ccw')}`,
            'wide sub spread',
          ),
        ])
      }
    } catch {}
  }
  dialog(
    'Save protection',
    '<p class="fine">Three rolling copies, up to one every 30 minutes of play, plus separate checkpoints. Clearing site data deletes local copies. Export a file to keep one elsewhere.</p>' +
      (rows
        .sort((a, b) => b[0] - a[0])
        .map((a) => a[1])
        .join('') || '<p>No checkpoints yet.</p>') +
      '<hr><h3>Cloud folder</h3>' +
      (window.showOpenFilePicker && window.showSaveFilePicker
        ? handle
          ? '<p>Linked for this session. Checks for changes before each write, every five minutes while open.</p>' +
            btn('sync-now', 'Sync now', 'primary wide') +
            btn('sync-stop', 'Disconnect', 'sub wide')
          : '<p class="fine">Choose a file in a folder your device syncs. Reconnect each session. Changes from another device pause writing for review. Use one device at a time.</p>' +
            btn('sync-new', 'Create linked copy', 'primary wide') +
            btn('sync-open', 'Connect existing copy', 'sub wide')
        : '<p class="fine">This browser supports manual transfer. Export to Files or Drive, then import the latest copy on the other device.</p>') +
      btn('export', 'Export record', 'sub wide') +
      btn('import', 'Import record', 'sub wide'),
    'Settings · Recovery',
  )
}
export function snapshot(i, validate) {
  return validate(get(i))
}
const read = async (h) => {
  const f = await h.getFile()
  if (f.size > 1e6) throw Error()
  return f.text()
}
export function unlink() {
  handle = null
  base = null
}
async function write(h, expected, raw) {
  const stream = await h.createWritable()
  try {
    if ((await read(h)) !== expected) throw Error()
    await stream.write(raw)
    await stream.close()
  } catch (e) {
    await stream.abort().catch(() => {})
    throw e
  }
}
export async function sync(mode, s, validate, dialog, preview, toast) {
  if (writing) return mode === 'auto' ? undefined : toast('Finishing the current copy.')
  if (mode === 'stop') {
    unlink()
    return show(s, validate, dialog)
  }
  if (mode === 'auto' && (!handle || Date.now() < nextSync)) return
  writing = true
  try {
    const opts = {
      types: [{ description: 'Bureau record', accept: { 'application/json': ['.json'] } }],
    }
    if (mode === 'open' || mode === 'new') {
      unlink()
      const h =
        mode === 'new'
          ? await window.showSaveFilePicker({ ...opts, suggestedName: 'bureau-sync.json' })
          : (await window.showOpenFilePicker(opts))[0]
      const raw = await read(h)
      if (raw) {
        const incoming = validate(raw)
        if (!dialog.active()) return
        handle = h
        base = raw
        nextSync = Infinity
        preview(incoming, true)
        return
      }
      if (mode !== 'new') throw Error()
      handle = h
      base = raw
    }
    if (!handle) return
    if (mode === 'now') nextSync = 0
    const h = handle,
      raw = JSON.stringify(s)
    await write(h, base, raw)
    if (handle !== h) return
    base = raw
    nextSync = Date.now() + 300000
    if (mode !== 'auto') {
      toast('Linked copy saved.')
      if (dialog.active()) show(s, validate, dialog)
    }
  } catch (e) {
    unlink()
    if (e.name !== 'AbortError') {
      const msg = 'File changed or unavailable. Sync paused. Reconnect to review both copies.'
      if (mode !== 'auto' && dialog.active())
        dialog('Copy unchanged', '<p>' + msg + '</p>' + btn('vault', 'Save protection', 'sub wide'))
      else toast(msg)
    }
  } finally {
    writing = false
  }
}
export function pending() {
  return nextSync === Infinity && !!handle
}
export function attach() {
  nextSync = Date.now() + 300000
}
export function compare(s, incoming, linked, dialog) {
  dialog(
    'Review records',
    `<div class="fileblock"><b>This device</b><p>${summary(s)}</p></div><div class="fileblock"><b>${linked ? 'Linked file' : 'Selected copy'}</b><p>${summary(incoming)}</p></div><p class="fine">Restoring saves an undo copy first. Progress made after the selected copy will be replaced.</p>` +
      btn(
        'restore',
        linked ? 'Use linked record on this device' : 'Replace record',
        'primary wide',
      ) +
      (linked ? btn('sync-now', 'Replace linked file with this device', 'sub wide') : '') +
      btn('close', 'Cancel', 'sub wide'),
    'Save protection',
  )
}
