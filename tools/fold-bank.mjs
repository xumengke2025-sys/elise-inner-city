import { inProject, ffmpeg } from './fold-paths.mjs'
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
export const dir = path.resolve('_render-temp/fold')
if (
  !inProject(dir) ||
  !inProject(fs.realpathSync(dir)) ||
  fs.statfsSync(dir).bavail * fs.statfsSync(dir).bsize < 600e6
)
  throw Error('请使用有足够空间的项目目录')
for (const key of ['TEMP', 'TMP', 'TMPDIR']) process.env[key] = dir
export const ff = ffmpeg
const cache = {}
export const freq = (n) => 440 * 2 ** ((n - 69) / 12)
export function load(id) {
  if (cache[id]) return cache[id]
  const file = path.join(dir, 'vsco', id + '.wav')
  const buf = fs.readFileSync(file)
  function chunk(name) {
    for (let i = 12; i < buf.length - 8; ) {
      if (buf.toString('ascii', i, i + 4) === name) return i + 8
      const l = buf.readUInt32LE(i + 4)
      i += 8 + l + (l & 1)
    }
    throw Error(name)
  }
  const p = chunk('fmt '),
    a = chunk('data'),
    channels = buf.readUInt16LE(p + 2)
  const hz = buf.readUInt32LE(p + 4),
    bytes = buf.readUInt16LE(p + 14) / 8
  const n = Math.floor(buf.readUInt32LE(a - 4) / (bytes * channels))
  const data = new Float32Array(n)
  let peak = 0,
    m = 0,
    block = 0,
    rms = 0,
    dc = 0
  if (![2, 3].includes(bytes)) throw Error('unexpected PCM format ' + id + bytes)
  for (let i = 0; i < n; i++) {
    let j = a + i * bytes * channels
    const q =
      (buf.readIntLE(j, bytes) + (channels === 2 ? buf.readIntLE(j + bytes, bytes) : 0)) /
      (2 ** (bytes * 8 - 1) * channels)
    dc += 0.0016 * (q - dc)
    const v = (data[i] = q - dc)
    if (Math.abs(v) > peak) {
      peak = Math.abs(v)
      m = i / hz
    }
    block += v * v
    if ((i + 1) % 2205 === 0) {
      rms = Math.max(rms, Math.sqrt(block / 2205))
      block = 0
    }
  }
  let start = data.findIndex((a) => Math.abs(a) > peak * 0.048)
  start = Math.max(0, start - Math.round(0.012 * hz))
  return (cache[id] = {
    id,
    data: data.subarray(start),
    hz,
    peak,
    rms,
    start: start / hz,
    max: m - start / hz,
  })
}
export function rootKey(id) {
  const [name, key] = id.split('-')
  if (['bass', 'cym'].includes(name)) return 60
  const note = 'C D EF G A B'.indexOf(key[0]) + (key.includes('#') ? 1 : 0)
  const shift = name === 'harp' || name === 'solo' ? 1 : 2
  const tune = name === 'harp' ? -0.078 : name === 'bell' ? 0.11 : 0
  return 12 * (+key.slice(-1) + shift) + note + tune
}
export function analyze(sample) {
  const { hz, data } = sample
  const N = 32768
  const re = new Float64Array(N),
    im = new Float64Array(N)
  const offset = Math.max(0, Math.min(data.length - N, (Math.round(sample.max * hz) - N / 3) | 0))
  for (let i = 0; i < N; i++) re[i] = (data[i + offset] || 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N))
  for (let i = 1, j = 0; i < N; i++) {
    let q = N >> 1
    while (j & q) {
      j ^= q
      q >>= 1
    }
    j |= q
    if (j > i) {
      const z = re[i]
      re[i] = re[j]
      re[j] = z
    }
  }
  for (let d = 2; d <= N; d *= 2) {
    const a = (-2 * Math.PI) / d
    for (let x = 0; x < d / 2; x++) {
      const c = Math.cos(a * x),
        s = Math.sin(a * x)
      for (let j = x; j < N; j += d) {
        let k = j + d / 2,
          r = c * re[k] - s * im[k],
          u = c * im[k] + s * re[k]
        re[k] = re[j] - r
        im[k] = im[j] - u
        re[j] += r
        im[j] += u
      }
    }
  }
  const f = re.map((r, i) => Math.hypot(r, im[i]))
  const peaks = []
  for (let i = 16; i < N / 2; i++) {
    if (f[i] <= f[i - 1] || f[i] <= f[i + 1]) continue
    const hz1 = ((i + (0.5 * (f[i - 1] - f[i + 1])) / (f[i - 1] + f[i + 1] - 2 * f[i])) * hz) / N
    peaks.push([69 + 12 * Math.log2(hz1 / 440), f[i]])
  }
  peaks.sort((x, y) => y[1] - x[1])
  return peaks
    .slice(0, 5)
    .map(([n, p]) => n.toFixed(2) + '@' + Math.round((100 * p) / peaks[0][1]))
    .join(' ')
}
export const files = JSON.parse(fs.readFileSync(path.join(dir, 'vsco', 'parts.json'))).map((o) => o.id)
if (pathToFileURL(process.argv[1]).href === import.meta.url) {
  for (const id of files) {
    const s = load(id)
    console.log(id, s.rms.toFixed(4), s.peak.toFixed(3), s.start.toFixed(2), s.max.toFixed(2), analyze(s))
  }
}
