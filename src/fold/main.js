import { speed, pace } from './walk.js'
import { stage } from './stage.js'
import { moods, single, blend, phase, ease, unit } from './feelings.js'
import { interfaceFor } from './ornament.js'
import { soundtrack } from './music.js'
import { clamp, TAU } from '../atelier.js'

const args = new URLSearchParams(location.search)
const shooting = args.has('shoot'),
  inspect = args.has('inspect')
const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches
const frame = document.querySelector('#stage')
const audio = soundtrack()
let s,
  prev,
  toast,
  time = 0,
  route = 0,
  age = 0,
  near = 0,
  wrap = 0,
  turn = 0,
  pitch = 0,
  zoom = 1,
  clean = 0,
  lost = false,
  dirty = true
const initMood = clamp(Number.parseInt(args.get('m') || '0') || 0, 0, 11)
const ui = {
  index: initMood,
  level: 100,
  paused: reduce || args.has('paused'),
  near: false,
  clean: false,
  auto: !reduce && !args.has('paused'),
  music: false,
}
// Welcome shot uses the same camera and hinges as the playable view.
const welcome = !ui.paused && !shooting && !args.has('m') && !args.has('direct')
let intro = welcome ? 0 : 3.79,
  skip = false
let weights = single(ui.index),
  from = weights,
  target = weights,
  transition = 1,
  duration = 2.46
const { display } = interfaceFor(action)
const notice = document.querySelector('#notice')
function tell(m) {
  notice.textContent = m
  notice.hidden = false
  clearTimeout(toast)
  toast = setTimeout(() => (notice.hidden = true), 2600)
}
function toStrength(n, d) {
  from = weights
  target = single(ui.index, n / 100)
  transition = 0
  duration = reduce ? 0 : d
  if (!duration) {
    transition = 1
    weights = target
  }
}
function choose(i, manual) {
  ui.index = (i + 12) % 12
  if (manual) {
    ui.auto = false
    if (!ui.level) ui.level = 100
  }
  age = 0
  toStrength(ui.level, manual ? 2.08 : 2.87)
  audio.strength(ui.level / 100)
  if (ui.music) audio.change(ui.index)
  display(ui)
  dirty = true
}
const pointers = new Map()
function reset() {
  turn = pitch = 0
  zoom = 1
  document.body.classList.remove('adjusted')
}
function enter(nearby) {
  if ((!ui.near && nearby) || (ui.near && !nearby)) {
    if (near === 0 || near === 1) wrap = Math.round((pace * route + 0.391 - 0.121) / TAU) * TAU
  }
  ui.near = nearby
  reset()
}
function action(a, v) {
  if (!['music', 'pause', 'hide'].includes(a)) skip = true
  if (typeof a === 'number') return choose(a, true)
  if (a === 'next' || a === 'prev') return choose(ui.index + (a === 'next' ? 1 : -1), true)
  if (a === 'auto') {
    ui.auto = !ui.auto
    if (ui.auto) {
      ui.paused = false
      age = 0
      if (!ui.level) {
        ui.level = 100
        toStrength(100, 1)
        audio.strength(1)
      }
    }
  }
  if (a === 'pause' && !lost) ui.paused = !ui.paused
  if (a === 'home') {
    reset()
  }
  if (a === 'focus') enter(!ui.near)
  if (a === 'hide') ui.clean = !ui.clean
  if (a === 'music') {
    try {
      ui.music = audio.toggle(ui.index)
    } catch {
      tell('设备无法播放音乐')
    }
  }
  if (a === 'strength') {
    ui.auto = false
    ui.level = v
    audio.strength(v / 100)
    toStrength(v, 0.155)
  }
  display(ui)
  dirty = true
}
document.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.repeat || e.isComposing) return
  const k = e.key.toLowerCase()
  if (
    e.target.tagName === 'INPUT' &&
    ['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'home', 'end'].includes(k)
  )
    return
  if (k === 'escape') {
    if (ui.clean) action('hide')
    else {
      enter(false)
      display(ui)
      dirty = true
    }
    return
  }
  const a = {
    arrowleft: 'prev',
    arrowright: 'next',
    ' ': 'pause',
    z: 'focus',
    m: 'music',
    h: 'hide',
    r: 'home',
    a: 'auto',
  }[k]
  if (a) {
    e.preventDefault()
    action(a)
  }
})
function pinch() {
  const [a, b] = pointers.values()
  return Math.hypot(a.x - b.x, a.y - b.y)
}
let down, tap
frame.onpointerdown = (e) => {
  if (e.button > 0) return
  skip = true
  frame.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId, e)
  down = pointers.size === 1 ? e : null
}
frame.onpointermove = (e) => {
  const p = pointers.get(e.pointerId)
  if (!p) return
  const d = pointers.size >= 2 ? pinch() : 0
  pointers.set(e.pointerId, e)
  if (d) zoom = clamp((zoom * d) / Math.max(1, pinch()), 0.435, 1.87)
  else {
    turn -= (e.x - p.x) * 0.0056
    pitch = clamp(pitch + (e.y - p.y) * 0.0034, -0.304, 0.82)
  }
  document.body.classList.add('adjusted')
  dirty = true
}
frame.onpointerup = (e) => {
  pointers.delete(e.pointerId)
  if (!down || Math.hypot(down.x - e.x, down.y - e.y) > 6) return
  const now = performance.now()
  const hitsWatch = !ui.near && s?.camera && insideWatch(e)
  const double = tap && now - tap.time < 346 && Math.hypot(e.x - tap.x, e.y - tap.y) < 21
  if (double) {
    if (!tap.opened) action('focus')
    tap = null
  } else {
    if (hitsWatch) action('focus')
    tap = { time: now, x: e.x, y: e.y, opened: hitsWatch }
  }
  down = null
}
function insideWatch(e) {
  const cam = s.camera,
    axis = cam.position.clone()
  const center = axis.set(0, 1.7, 0).project(cam)
  return (
    Math.hypot(e.x - (0.5 + 0.5 * center.x) * innerWidth, e.y - (0.5 - 0.5 * center.y) * innerHeight) <
    Math.max(25, (innerHeight / s.inspect().H) * 2.28)
  )
}
frame.onpointercancel = frame.onlostpointercapture = (e) => {
  pointers.delete(e.pointerId)
}
frame.onwheel = (e) => {
  skip = true
  e.preventDefault()
  zoom = clamp(zoom * Math.exp(0.001 * e.deltaY), 0.435, 1.87)
  document.body.classList.add('adjusted')
  dirty = true
}
function drive(dt) {
  if (intro < 3.79 && (!ui.paused || skip)) {
    intro = Math.min(3.79, intro + dt * (skip ? 4.9 : 1))
    dirty = true
  }
  if (!ui.paused) {
    time += dt
    route += dt * speed(weights)
    if (ui.auto) {
      age += dt
      if (age >= 8.3) choose(ui.index + 1, false)
    }
  }
  if (transition < 1) {
    transition = unit(transition + dt / duration)
    weights = blend(from, target, ease(transition))
    dirty = true
  }
  if (near !== +ui.near || clean !== +ui.clean) {
    const move = (a, b, rate) => (reduce ? b : a + Math.sign(b - a) * Math.min(Math.abs(b - a), dt * rate))
    near = move(near, +ui.near, 0.847)
    clean = move(clean, +ui.clean, 2.36)
    dirty = true
  }
  if (!dirty && ui.paused) return
  const r = innerWidth / innerHeight,
    phone = r <= 1.24
  const revealing = 1 - phase(intro, 0.77, 3.513),
    foreground = phase(intro, 1.227, 3.731)
  const n = 1 - (1 - ease(near)) * (1 - revealing),
    plain = ease(clean)
  const desktopShift = Math.min(1.26, 1 + Math.max(0, 1.6 - r) * 0.83)
  const cx = 0.5 + (1 - plain) * (phone ? 0 : (0.076 + 0.021 * n) * desktopShift)
  const cy = 0.5 + (1 - plain) * (phone ? (innerHeight <= 650 ? -0.149 : -0.128) : -0.061)
  const short = innerHeight < 610 && !phone
  const more = phone ? Math.max(1, Math.min(1.72, r * 1.93)) : r < 1.51 ? 1.084 : 1
  const roomForWings = !phone && r > 1.9 ? weights[11] * 0.089 : 0
  const factor = 1 + (1 - plain) * ((short ? 0.106 : 0) + (more - 1) + roomForWings)
  s?.draw(time, weights, {
    cx,
    cy,
    near: n,
    wrap,
    travel: route,
    turn: turn + 0.124 * revealing,
    pitch: pitch + 0.311 * Math.sin(revealing * Math.PI) - 0.064 * revealing,
    open: foreground,
    zoom: zoom * ((1 - n) * factor + n),
    rest: reduce && time === 0,
    bust: phone
      ? Math.max(5.96 - revealing * 1.43, (2.874 - 0.651 * revealing) / r)
      : 4.08 - revealing * 0.352,
    look: 1.284 + 0.033 * revealing,
  })
  dirty = false
}
function animate(now) {
  const dt = prev == null ? 0 : Math.min(0.124, Math.max(0, (now - prev) * 0.001))
  prev = now
  if (!document.hidden && !lost) drive(dt)
  requestAnimationFrame(animate)
}
window.addEventListener('resize', () => {
  s?.resize()
  dirty = true
})
document.addEventListener('visibilitychange', () => {
  prev = null
  audio.hidden(document.hidden)
})
frame.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  lost = true
  ui.paused = true
  display(ui)
  tell('三维画面暂时中断')
})
frame.addEventListener('webglcontextrestored', () => {
  lost = false
  prev = null
  dirty = true
})
async function init() {
  display(ui)
  try {
    s = stage(frame, shooting)
    await s.ready
  } catch (err) {
    console.warn(err)
    notice.textContent = '三维画面需要开启硬件加速的 WebGL 2 浏览器'
    notice.hidden = false
    return
  }
  drive(0)
  if (inspect)
    window.inspectCity = () => ({
      ...s.inspect(),
      ...ui,
      audio: audio.inspect(),
      intro,
      time,
      route,
      weights,
      nearWeight: near,
      zoom,
      pitch,
      cleanWeight: clean,
      travel: turn,
      transition,
    })
  if (inspect) window.bounceCity = (length, cues) => soundtrack().bounce(length, cues)
  if (shooting) window.showCity = { s, single, moods, blend }
  else requestAnimationFrame(animate)
}
init()
