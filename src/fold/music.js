import { palette } from './palette.js'

// A common waltz theme. Each change reharmonizes the next eighth note.
const chords = [
  [50, 57, 62, 65, 69, 76], // Dm add9
  [46, 53, 62, 65, 69, 74], // Bb maj7
  [41, 53, 60, 65, 69, 72], // F
  [48, 55, 60, 64, 67, 74], // C add9
  [43, 50, 58, 62, 65, 69], // Gm
  [45, 52, 61, 64, 67, 70], // A7 b9
  [45, 52, 60, 64, 69, 72], // Am
  [50, 57, 62, 66, 69, 76], // D
  [43, 50, 59, 62, 67, 71], // G
  [51, 58, 63, 67, 70, 77], // Eb
  [45, 52, 61, 64, 69, 76], // A
  [50, 57, 63, 65, 69, 75], // D b9
]
const settings = [
  [68, [0, 1, 2, 3], 0],
  [100, [2, 3, 1, 2], 1],
  [93, [1, 3, 2, 3], 2],
  [78, [1, 2, 4, 3], 0],
  [123, [0, 5, 11, 5], 3],
  [58, [11, 4, 9, 5], 4],
  [114, [0, 9, 4, 5], 3],
  [57, [4, 0, 1, 6], 4],
  [52, [0, 4, 1, 6], 4],
  [70, [2, 6, 1, 4], 0],
  [80, [0, 1, 2, 3], 2],
  [88, [7, 8, 10, 7], 1],
]
const themes = [
  [4, -1, 5, 4, 2, -1, 3, 4, -1, 2, 1, -1, 2, -1, 4, 5, -1, 4, 3, -1, 2, 1, -1, -1],
  [2, 4, 5, 3, 4, 2, 3, 4, 3, 2, -1, 1, 2, 4, 5, 4, 3, 4, 5, -1, 4, 2, 3, -1],
  [1, -1, 2, 3, -1, 4, 3, -1, 4, 5, -1, -1, 2, 3, 4, 3, 4, 5, 4, -1, -1, 2, -1, -1],
  [4, 2, 4, 2, 4, 3, 4, 2, 3, 4, 3, 4, 4, 2, 4, 2, 4, 5, 3, 4, 3, 4, 3, -1],
  [4, -1, -1, 3, -1, -1, 2, -1, -1, -1, -1, -1, 3, -1, -1, 2, -1, 1, 2, -1, -1, -1, -1, -1],
]
export function soundtrack() {
  let ctx, master, send, echo, timer, ready, buffer
  let on = false,
    index = 0,
    step = 0,
    amount = 1,
    next = 0,
    volume = 1,
    voices = 0
  const active = new Set()
  function prepare(engine) {
    ctx = engine ?? new AudioContext()
    master = ctx.createGain()
    master.gain.value = 0.001
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -18
    comp.ratio.value = 3.5
    master.connect(comp).connect(ctx.destination)
    send = ctx.createGain()
    echo = ctx.createDelay(0.54)
    echo.delayTime.value = 0.341
    const damping = ctx.createBiquadFilter()
    damping.frequency.value = 2890
    const feedback = ctx.createGain()
    feedback.gain.value = 0.386
    send.gain.value = 0.29
    send.connect(echo).connect(damping)
    damping.connect(feedback).connect(echo)
    damping.connect(master)
    const bytes = Uint8Array.from(atob('SOUND_PALETTE'), (ch) => ch.charCodeAt(0))
    ready = ctx.decodeAudioData(bytes.buffer).then(
      (b) => {
        buffer = b
        return true
      },
      () => false,
    )
  }
  function note(instrument, n, t, level, len, pan = 0) {
    const part = palette
      .filter((x) => x[0] === instrument)
      .sort((a, b) => Math.abs(n - a[1]) - Math.abs(n - b[1]))[0]
    const [kind, pitch, start, duration] = part
    const rate = 2 ** ((n - pitch) / 12)
    const long = ['vc', 'va', 'vi'].includes(kind)
    let src
    if (buffer) {
      src = ctx.createBufferSource()
      src.buffer = buffer
      src.playbackRate.value = rate
      len = Math.min(len, (duration - 0.044) / rate)
    } else {
      src = ctx.createOscillator()
      src.type = 'sine'
      src.frequency.value = 440 * 2 ** ((n - 69) / 12)
      level *= 0.21
    }
    const v = ctx.createGain(),
      p = ctx.createStereoPanner()
    const a = long ? len * 0.285 : 0.007
    v.gain.setValueAtTime(0.0001, t)
    v.gain.linearRampToValueAtTime(level, t + a)
    v.gain.setValueAtTime(level, t + len * (long ? 0.587 : 0.464))
    v.gain.exponentialRampToValueAtTime(0.0001, t + len)
    p.pan.value = pan
    src.connect(v).connect(p)
    p.connect(master)
    p.connect(send)
    src.onended = () => {
      active.delete(src)
      src.disconnect()
      v.disconnect()
      p.disconnect()
    }
    if (buffer) src.start(t, start)
    else src.start(t)
    src.stop(t + len + 0.013)
    active.add(src)
    voices++
  }
  function play(t) {
    const [bpm, prog, theme] = settings[index]
    const dt = 30 / (68 + (bpm - 68) * amount)
    const i = step % 6,
      bar = Math.floor(step / 6) % 4,
      j = step % 24
    const c = chords[amount < 0.06 ? 0 : prog[bar]]
    const mellow = theme === 4,
      tense = theme === 3
    const key = themes[amount < 0.06 ? 0 : theme][j]
    if (i === 0) {
      note('harp', c[0], t, 0.45, dt * 6.4, -0.28)
      note('vc', c[0], t, 0.186 + 0.112 * amount, dt * 7.2, 0.14)
      if (amount > 0.22) note('va', c[2], t + 0.044, 0.158, dt * 6.2, -0.21)
      if (amount > 0.62 && (!mellow || bar % 2 === 0)) note('vi', c[3], t + 0.052, 0.12, dt * 6.87, -0.27)
    }
    if (key >= 0 && (amount > 0.28 || i % 3 === 0)) {
      note(tense ? 'pizz' : 'harp', c[key] + (index === 2 && bar === 3 ? 12 : 0), t, 0.45, dt * 4.28, 0.24)
      if ((i === 0 || (i === 3 && theme === 1)) && amount > 0.36)
        note('bell', c[key] + 12, t + 0.012, 0.124 * amount, dt * 4.63, 0.366)
    }
    if (amount > 0.48 && (i === 2 || i === 4 || (tense && i % 2))) {
      note(
        mellow ? 'harp' : 'pizz',
        c[i === 2 ? 1 : 2],
        t + 0.008,
        (mellow ? 0.155 : 0.274) * amount,
        dt * 2.28,
        -0.32,
      )
    }
    if (!mellow && amount > 0.75 && (i === 1 || i === 5)) {
      note('harp', c[i === 1 ? 2 : 3], t + 0.004, 0.196, dt * 2.2, -0.13)
    }
    step++
    return dt
  }
  function tick() {
    if (!on || document.hidden || ctx.state !== 'running') return
    next = Math.max(next, ctx.currentTime + 0.01)
    while (next < ctx.currentTime + 0.133) next += play(next)
  }
  function halt() {
    clearInterval(timer)
    timer = undefined
    if (!ctx) return
    master.gain.cancelScheduledValues(ctx.currentTime)
    master.gain.setTargetAtTime(0.00001, ctx.currentTime, 0.024)
    for (const s of active) s.stop(ctx.currentTime + 0.14)
  }
  function run() {
    ctx.resume().catch(() => {})
    ready.then(() => {
      if (!on || document.hidden || timer) return
      next = ctx.currentTime + 0.028
      master.gain.cancelScheduledValues(ctx.currentTime)
      master.gain.setTargetAtTime(0.89 * volume, ctx.currentTime, 0.035)
      tick()
      timer = setInterval(tick, 61)
    })
  }
  async function bounce(length, cues) {
    // Offline capture uses the same instruments, envelopes, timebase and
    // harmony changes as the interactive score. No realtime clock is run.
    if (ctx) throw Error('Use a fresh soundtrack for offline capture')
    const rate = 48000
    prepare(new OfflineAudioContext(2, Math.round(rate * length), rate))
    if (!(await ready)) throw Error('Audio sprite failed to decode')
    let time = 0
    master.gain.setValueAtTime(0, 0)
    for (let p = 0; p < cues.length; p++) {
      const { when, i, level } = cues[p]
      const end = cues[p + 1]?.when ?? length
      if (i !== index) {
        step = 0
        time = Math.min(time, when + 0.12)
      }
      index = i
      amount = level / 100
      master.gain.setTargetAtTime(0.89 * (0.59 + 0.41 * amount), when, 0.102)
      time = Math.max(time, when + 0.005)
      while (time < end && time < length - 1.06) time += play(time)
    }
    master.gain.setTargetAtTime(0, length - 1, 0.195)
    return ctx.startRendering()
  }
  return {
    bounce,
    toggle(i) {
      if (!ctx) prepare()
      on = !on
      index = i
      step = 0
      if (on) run()
      else halt()
      return on
    },
    change(i) {
      if (index !== i) {
        index = i
        step = 0
        next = Math.min(next, (ctx?.currentTime || 0) + 0.119)
      }
    },
    strength(a) {
      amount = a
      volume = 0.59 + 0.41 * a
      if (ctx && on) master.gain.setTargetAtTime(0.89 * volume, ctx.currentTime, 0.133)
    },
    hidden(b) {
      if (!ctx) return
      if (b) {
        halt()
        ctx.suspend().catch(() => {})
      } else if (on) run()
    },
    inspect: () => ({
      state: ctx?.state || 'off',
      sampled: !!buffer,
      voices,
      active: active.size,
      index,
      amount,
      on,
      timer: !!timer,
    }),
  }
}
