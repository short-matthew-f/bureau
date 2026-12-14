// The game owns time and scores. These effects own only pixels and audio.
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const pending = new Set()
export const moving = () =>
  !document.hidden && !reduced.matches && !document.body.classList.contains('still')
export function interrupt() {
  for (const stop of [...pending]) stop()
  for (const a of document.getAnimations()) if (a.id === 'bureau') a.cancel()
}
reduced.addEventListener('change', interrupt)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) interrupt()
})

// Advance by elapsed display time rather than by a fixed number of frames.
// Switching apps mid-flight must never leave the board waiting for a frame.
export function timeline(ms, draw) {
  if (!moving()) return Promise.resolve()
  return new Promise((resolve, reject) => {
    let raf
    function stop() {
      pending.delete(stop)
      cancelAnimationFrame(raf)
      resolve()
    }
    pending.add(stop)
    const start = performance.now()
    function step(now) {
      const t = Math.max(0, Math.min(1, (now - start) / ms))
      try {
        draw?.(t)
      } catch (error) {
        reject(error)
        stop()
        return
      }
      if (t >= 1 || !moving()) stop()
      else raf = requestAnimationFrame(step)
    }
    step(start)
  })
}
export function animate(el, frames, duration, delay = 0, easing = 'ease-out') {
  if (!el?.animate || !moving()) return
  return el.animate(frames, {
    id: 'bureau',
    duration,
    delay,
    easing,
    fill: delay ? 'backwards' : 'none',
  })
}
export function transient(el, frames, duration, delay = 0, easing) {
  const a = animate(el, frames, duration, delay, easing)
  if (!a) {
    el.remove()
    return
  }
  a.onfinish = a.oncancel = () => el.remove()
}
export function element(parent, cls, text = '') {
  const el = document.createElement('div')
  el.className = cls
  el.textContent = text
  el.setAttribute('aria-hidden', 'true')
  parent.append(el)
  return el
}
export function punch(el, power = 1, delay = 0) {
  const p = power * 0.1
  animate(
    el,
    [
      { scale: '1' },
      { scale: `${1 + p} ${1 - p}`, offset: 0.16 },
      { scale: `${1 - p * 0.38} ${1 + p * 0.6}`, offset: 0.47 },
      { scale: '1' },
    ],
    210,
    delay,
  )
}
export function resist(el, vertical = false) {
  const axis = vertical ? 'Y' : 'X'
  animate(
    el,
    [0, -3, 2, -1, 0].map((v) => ({ transform: `translate${axis}(${v}px)` })),
    160,
  )
}
// Small rectangular offcuts follow a ballistic arc. A whole cascade has
// the same particle budget as a single big clear.
export function flecks(parent, x, y, count = 5, color = '#ffd071', delay = 0) {
  if (!parent || !moving()) return
  const available = 36 - document.querySelectorAll('.offcut').length
  for (let i = 0; i < count && i < available; i++) {
    const el = element(parent, 'offcut')
    el.style.cssText = `left:${x}%;top:${y}%;background:${i % 3 ? color : '#fffbda'}`
    const u = (i + 0.5) / count
    const dx = (u - 0.5) * 86,
      dy = -(16 + 9 * (i % 3) + 20 * Math.sin(u * Math.PI))
    const a = animate(
      el,
      [0, 0.25, 0.5, 0.75, 1].map((t) => ({
        transform: `translate(${dx * t}px,${t * (dy + 56 * t)}px) rotate(${i * 57 + 300 * t}deg)`,
        opacity: t < 0.5 ? 1 : 2 - 2 * t,
      })),
      275 + (i % 3) * 27,
      delay,
      'linear',
    )
    if (!a) {
      el.remove()
      return
    }
    a.onfinish = a.oncancel = () => el.remove()
  }
}

// A short filtered noise transient gives paper a dry edge. A falling
// oscillator underneath supplies a different weight for wood, ink and metal.
export function audio(enabled) {
  let ctx, noise, master
  function open() {
    if (!enabled() || document.hidden || !window.AudioContext) return false
    if (!ctx) {
      try {
        ctx = new AudioContext()
        master = ctx.createGain()
        master.gain.value = 0.6
        master.connect(ctx.destination)
        noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.12), ctx.sampleRate)
        const samples = noise.getChannelData(0)
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
      } catch {
        ctx = null
        return false
      }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    return true
  }
  function voice(hz, to, duration, volume, delay = 0, texture = false) {
    if (!open()) return
    const t = ctx.currentTime + delay / 1000
    const gain = ctx.createGain()
    const source = texture ? ctx.createBufferSource() : ctx.createOscillator()
    if (texture) {
      source.buffer = noise
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = hz
      filter.Q.value = 0.8
      source.connect(filter).connect(gain)
    } else {
      source.frequency.setValueAtTime(hz, t)
      source.frequency.exponentialRampToValueAtTime(to, t + duration)
      source.connect(gain)
    }
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.004)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    gain.connect(master)
    source.start(t)
    source.stop(t + duration + 0.003)
  }
  const chime = (hz = 440, delay = 0) => voice(hz, hz, 0.17, 0.068, delay)
  function knock(material = 'paper', delay = 0) {
    const [pitch, edge, length] = {
      wood: [215, 1150, 0.15],
      ink: [260, 2600, 0.105],
      paper: [475, 3850, 0.068],
      metal: [760, 4800, 0.095],
      soft: [165, 640, 0.09],
    }[material]
    voice(pitch, pitch * 0.39, length, 0.125, delay)
    voice(edge, edge, 0.075, 0.155, delay, true)
  }
  function mute() {
    if (ctx) {
      master.gain.value = 0
      ctx.close().catch(() => {})
      ctx = null
    }
  }
  return { knock, chime, mute }
}
