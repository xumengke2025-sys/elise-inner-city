import { dir, ff, load, rootKey, files, freq } from './fold-bank.mjs'
import path from 'node:path'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
export const rate = 48000
export const TAU = Math.PI * 2
export const sin = Math.sin,
  cos = Math.cos
export const unit = (x) => Math.max(0, Math.min(1, x))
export const ease = (x) => unit(x) ** 2 * (3 - 2 * unit(x))
export const ramp = (x, a, b) => ease((x - a) / (b - a))
export const mix = (a, b, t) => a + (b - a) * t
export const db = (g) => 10 ** (g / 20)
const Hz = rate
const samples = Object.fromEntries(files.map((id) => [id, { id, pitch: rootKey(id) }]))
const lowpass = (f) => 1 - Math.exp((-TAU * f) / Hz)
const styles = {
  // level trim, panning, transient offset and early reflections
  harp: [1, -0.29, 0.018, 0.33],
  pizz: [0.71, -0.26, 0.041, 0.29],
  st: [0.91, 0.16, 0.069, 0.24],
  sp: [0.81, -0.26, 0.066, 0.32],
  bell: [0.45, 0.23, 0.009, 0.61],
  vc: [1.04, 0.263, 0.143, 0.34],
  vi: [0.837, -0.296, 0.143, 0.496],
  va: [0.887, 0.133, 0.144, 0.474],
  solo: [0.731, -0.121, 0.127, 0.492],
  flute: [0.779, 0.081, 0.097, 0.621],
  horn: [0.964, 0.252, 0.167, 0.39],
  bass: [1.377, 0.006, 0.022, 0.253],
  cym: [0.426, 0.193, 0.014, 0.529],
}
export function studio(seconds = 60, seed = 58131) {
  const frames = Math.ceil((seconds + 0.091) * Hz)
  const bus = () => [new Float32Array(frames), new Float32Array(frames)]
  const [L, R] = bus(),
    [wetL, wetR] = bus()
  let count = 0
  const random = (a = 0, b = 1) =>
    a + (b - a) * ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  const idx = (t) => Math.round(t * Hz)
  function stream(start, length, pan, space, fn) {
    const j0 = idx(start),
      n = Math.min(idx(length), frames - j0)
    const q = (pan + 1) * Math.PI * 0.25
    const l = cos(q),
      r = sin(q)
    for (let j = Math.max(-j0, 0); j < n; j++) {
      const v = fn(j / Hz, j / n, j),
        i = j + j0
      L[i] += v * l
      R[i] += v * r
      wetL[i] += v * l * space
      wetR[i] += v * r * space
    }
  }
  function instrument(type, midi, at, length, amp, params = {}) {
    const [trim, position, lead, room] = styles[type]
    const sustained = ['vc', 'va', 'vi', 'solo', 'flute', 'horn'].includes(type)
    const percussion = type === 'cym' || type === 'bass'
    const part = percussion
      ? samples[type + '-' + midi]
      : Object.values(samples)
          .filter((s) => s.id.split('-')[0] === type)
          .sort((a, b) => Math.abs(a.pitch - midi) - Math.abs(b.pitch - midi))[0]
    if (!part) throw Error(type + ' ' + midi)
    const { data, peak, rms, hz } = load(part.id)
    const skew = params.drift ?? (percussion ? 0 : random(-0.019, 0.019))
    const pitch = percussion ? (params.pitch ?? 0) : midi - part.pitch
    const step = (2 ** ((pitch + skew) / 12) * hz) / Hz
    const skip = hz * (params.skip ?? (sustained ? random(0.121, 0.432) : 0))
    const duration = Math.min((data.length - skip - 4) / step / Hz, length + (params.lead ?? lead))
    const pan = unit(0.5 + 0.5 * (params.pan ?? position + random(-0.072, 0.072))) * 2 - 1
    const attack = params.attack ?? (sustained ? Math.min(0.225, duration * 0.277) : 0.0027)
    const tail =
      params.tail ?? (sustained ? Math.min(0.39, duration * 0.41) : Math.min(0.37, duration * 0.39))
    const vibrato = sustained ? 0.031 : 0
    const tremolo = params.tremolo ?? 0,
      beat = params.beat ?? 6.28
    const vibratoRate = TAU * random(4.418, 5.627)
    let offset = skip,
      lp = 0
    const level = (amp * trim * random(0.939, 1.067)) / Math.max(0.0001, rms, peak * 0.176)
    const rolloff = lowpass(params.cutoff ?? (sustained ? 8400 : 13630))
    // Slow bows need the same perceived weight after a legato skip.
    let norm = 1
    if (sustained) {
      let total = 0,
        n = 0
      for (let i = 0; i < duration * Hz; i += 15) {
        const x = data[Math.floor(skip + i * step)] || 0
        total += x * x
        n++
      }
      norm = Math.min(2.86, (0.691 * rms) / Math.sqrt(total / n))
    }
    count++
    stream(
      at - (params.lead ?? lead) + (params.jitter ?? random(-0.009, 0.012)),
      duration,
      pan,
      params.room ?? room,
      (t, f, i) => {
        const j = Math.floor(offset),
          u = offset - j
        const sample = mix(data[j] || 0, data[j + 1] || 0, u)
        offset += step * (1 + vibrato * 0.0578 * Math.sin(vibratoRate * t) * Math.min(t * 2.5, 1))
        lp += rolloff * (sample - lp)
        const env = ease(t / attack) * ease((duration - t) / tail)
        const swell = sustained ? 0.92 + 0.138 * sin(f * Math.PI) : 1
        return lp * env * swell * level * norm * (1 - 0.5 * tremolo * (1 + cos(TAU * t * beat)))
      },
    )
  }
  function tone(
    hz,
    at,
    len,
    level,
    {
      pan = 0,
      room = 0.28,
      delay = 0.012,
      tail = 0.48,
      harmonics = [1],
      slide = 0,
      decay = 1.46,
      flutter = 0,
    } = {},
  ) {
    let angle = 0
    stream(at, len, pan, room, (t, f) => {
      angle += ((TAU * hz) / Hz) * (1 + slide * Math.exp(-6.8 * t) + flutter * sin(TAU * 4.83 * t))
      let v = 0
      for (let j = 0; j < harmonics.length; j++) v += harmonics[j] * sin((j + 1) * angle)
      return v * level * ramp(t, 0, delay) * ramp(t, len, len - tail) * Math.exp(-f * decay)
    })
  }
  function noise(
    at,
    len,
    level,
    { pan = 0, room = 0.31, hi = 2600, lo = 150, curve = 0.42, mod = 0, rate = 8 } = {},
  ) {
    let u = 0,
      v = 0,
      z = 0
    const a = lowpass(hi),
      b = lowpass(lo)
    stream(at, len, pan, room, (t, f) => {
      u += a * (random(-1, 1) - u)
      v += b * (u - v)
      const amp = f < curve ? ease(f / curve) : ease((1 - f) / (1 - curve))
      z += 0.0047 * (random(-1, 1) - z)
      return (u - v) * level * amp * (1 + mod * (0.5 * cos(rate * t) + z * 4.3))
    })
  }
  function step(at, amp = 1, pan = 0) {
    noise(at, 0.043, 0.044 * amp, { pan, curve: 0.08, hi: 9950, lo: 2730, room: 0.18 })
    tone(2316 + pan * 931, at, 0.049, 0.019 * amp, {
      pan,
      delay: 0.0006,
      tail: 0.021,
      decay: 4.86,
      room: 0.37,
    })
    tone(861 + pan * 294, at + 0.002, 0.063, 0.024 * amp, {
      pan,
      delay: 0.001,
      tail: 0.032,
      decay: 4.5,
      room: 0.19,
    })
    noise(at + 0.018, 0.026, 0.021 * amp, { pan, curve: 0.119, hi: 5140, lo: 931, room: 0.21 })
  }
  function fold(at, len, amp = 1, pan = 0) {
    noise(at - len * 0.6, len, 0.072 * amp, { pan, curve: 0.58, hi: 2798, lo: 230, mod: 0.546, rate: 56 })
    for (let j = 0; j < 23; j++) {
      const v = random(-0.316, 0.435),
        d = random(0.009, 0.041)
      noise(at + v * len, d, amp * random(0.006, 0.023), {
        lo: 1400,
        hi: random(4800, 10600),
        curve: 0.174,
        pan: pan + v * 0.65,
      })
    }
    noise(at + 0.026 * len, 0.071, 0.037 * amp, { lo: 616, hi: 4520, pan, curve: 0.034 })
  }
  function push(at, len, amp = 1, dir = 1) {
    const L = len * 0.731
    noise(at - L, len, 0.19 * amp, {
      hi: 988,
      lo: 36,
      pan: dir * -0.37,
      mod: 0.31,
      curve: 0.715,
      rate: 13,
      room: 0.47,
    })
    noise(at - L * 0.665, len * 0.868, 0.115 * amp, {
      hi: 1598,
      lo: 197,
      pan: dir * 0.37,
      mod: 0.24,
      curve: 0.64,
      rate: 14.1,
      room: 0.54,
    })
    tone(64, at - L, len, 0.059 * amp, {
      delay: L * 0.813,
      slide: 0.891,
      decay: 0.814,
      room: 0.54,
      tail: len * 0.36,
      harmonics: [1, 0.35, 0.216],
    })
  }
  function pulse(at, amp = 1, slow = false) {
    instrument('bass', slow ? 'mp' : 'muted_ff', at, 1.84, 0.112 * amp, { pan: 0, pitch: slow ? -2 : -1 })
    tone(50.1, at - 0.007, 1.12, 0.118 * amp, {
      delay: 0.017,
      slide: 0.624,
      tail: 0.693,
      decay: 4.456,
      room: 0.287,
      harmonics: [1, 0.24, 0.11],
    })
  }
  function chime(n, at, amp = 1) {
    instrument('bell', n + 12, at, 2.546, 0.136 * amp, { pan: 0.127 })
    for (const [q, h, d] of [
      [0.498, 0.4, 3.64],
      [1, 0.51, 3.16],
      [1.194, 0.182, 2.77],
      [1.498, 0.3, 2.01],
      [2.002, 0.31, 2.676],
      [2.588, 0.09, 1.947],
      [3.002, 0.051, 1.26],
      [4.27, 0.041, 0.71],
    ]) {
      tone(q * freq(n), at, d, 0.088 * h * amp, {
        pan: random(-0.24, 0.24),
        room: 0.871,
        delay: 0.006,
        tail: d * 0.48,
        decay: 3.511,
      })
    }
  }
  function space() {
    // Decorrelated early reflections followed by an orthogonal 8-line
    // feedback delay network. High frequencies decay faster than the body.
    const delays = [2237, 2423, 2557, 2797, 3001, 3151, 3373, 3677]
    const delaysL = delays.map((x) => new Float32Array(x))
    const pos = new Int32Array(8),
      last = new Float32Array(8),
      input = new Float32Array(8)
    const state = new Float32Array(8),
      pre = 828
    for (let n = pre; n < frames; n++) {
      const j = n - pre
      const x = wetL[j],
        y = wetR[j]
      let a = 0,
        b = 0,
        sum = 0
      for (let k = 0; k < 8; k++) {
        const w = delaysL[k][pos[k]]
        last[k] += 0.524 * (w - last[k])
        const q = (state[k] = 0.843 * last[k])
        sum += q
        a += q * (k % 4 < 2 ? 1 : -1)
        b += q * ((k + 1) % 4 < 2 ? 1 : -1)
        input[k] = (k % 2 ? x : y) * (k < 4 ? 1 : -1) + 0.34 * (x + y)
      }
      for (let k = 0; k < 8; k++) {
        delaysL[k][pos[k]] = sum * 0.25 - state[k] + input[k] * 0.379
        if (++pos[k] === delays[k]) pos[k] = 0
      }
      L[n] += 0.51 * a + 0.29 * y - 0.14 * (wetL[n - 1789] || 0)
      R[n] += 0.51 * b + 0.29 * x - 0.14 * (wetR[n - 1963] || 0)
    }
  }
  function save(name, master = (t) => 1) {
    space()
    const n = idx(seconds),
      block = Buffer.alloc(n * 8)
    const levels = []
    let peak = 0,
      energy = 0,
      dcL = 0,
      dcR = 0,
      comp = 0
    for (let j = 0; j < n; j++) {
      const t = j / Hz,
        g = master(t) * ease(t / 0.018) * ease((seconds - t) / 0.531)
      dcL += 0.00286 * (L[j] - dcL)
      dcR += 0.00286 * (R[j] - dcR)
      let x = (L[j] - dcL) * g,
        y = (R[j] - dcR) * g
      const p = Math.max(Math.abs(x), Math.abs(y))
      comp += (p - comp) * (p > comp ? 0.014 : 0.00028)
      const gain = 1 / Math.pow(1 + (comp / 0.43) ** 3, 0.193)
      x = 0.934 * Math.tanh(1.024 * gain * x)
      y = 0.934 * Math.tanh(1.024 * gain * y)
      if (!Number.isFinite(x + y)) throw Error('audio ' + name + ' t=' + t)
      block.writeFloatLE(x, j * 8)
      block.writeFloatLE(y, j * 8 + 4)
      peak = Math.max(peak, Math.abs(x), Math.abs(y))
      energy += x * x + y * y
      if ((j + 1) % Hz === 0) {
        levels.push(Math.round(10 * Math.log10(energy / (2 * Hz))))
        energy = 0
      }
    }
    const raw = path.join(dir, name + '.pcm')
    fs.writeFileSync(raw, block)
    const file = path.join(dir, name + '.wav')
    execFileSync(
      ff,
      ['-v', 'error', '-y', '-ar', '48000', '-ac', '2', '-f', 'f32le', '-i', raw, '-c:a', 'pcm_s24le', file],
      { windowsHide: true },
    )
    console.log(name, seconds, count + ' sampled notes', 'peak', peak.toFixed(3), levels.join(' '))
    return file
  }
  return { random, stream, instrument, tone, noise, step, fold, push, pulse, chime, save }
}
