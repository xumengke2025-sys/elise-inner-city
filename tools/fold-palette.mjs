import { load, rootKey, dir, ff } from './fold-bank.mjs'
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
// Leave space after the fade so decoder delay never spills the next onset.
const ids =
  'harp-D2 harp-C3 harp-G3 harp-D4 harp-A4 harp-E5 harp-B5 pizz-G2 pizz-D3 pizz-A3 pizz-E4 bell-G4 bell-C5 bell-G5 vc-D2 va-C2 va-A3 vi-D3 vi-C4'.split(
    ' ',
  )
const hz = 44100
const chunks = [],
  map = []
let start = 0
for (const id of ids) {
  const { hz: sr, data, peak, rms } = load(id)
  if (sr !== hz) throw Error('samplerate ' + id)
  const [type] = id.split('-')
  const legato = ['vi', 'vc', 'va'].includes(type)
  const n = Math.round((legato ? 4.25 : type === 'pizz' ? 1.14 : type === 'harp' ? 3.48 : 2.25) * hz)
  const skip = legato ? Math.round(hz * 0.41) : 0
  const tail = legato ? 0.67 : 0.36
  const block = Buffer.alloc((n + 4410) * 2)
  const gain = Math.min(0.87 / peak, 0.22 / rms)
  for (let j = 0; j < n; j++) {
    const u = Math.min(1, j / (hz * (legato ? 0.086 : 0.0008)), (n - j) / (hz * tail))
    block.writeInt16LE(Math.round((data[skip + j] || 0) * gain * u * 32767), j * 2)
  }
  chunks.push(block)
  map.push([type, rootKey(id), +start.toFixed(5), +(n / hz).toFixed(5)])
  start += block.length / 2 / hz
}
const raw = path.join(dir, 'palette.s16')
fs.writeFileSync(raw, Buffer.concat(chunks))
const dest = path.resolve('src/fold')
execFileSync(
  ff,
  [
    '-loglevel',
    'error',
    '-y',
    '-ar',
    '44100',
    '-ac',
    '1',
    '-f',
    's16le',
    '-i',
    raw,
    '-ar',
    '32000',
    '-b:a',
    '80k',
    '-map_metadata',
    '-1',
    path.join(dest, 'palette.mp3'),
  ],
  { windowsHide: true },
)
fs.writeFileSync(
  path.join(dest, 'palette.js'),
  '// VS Chamber Orchestra CE, CC0. Instrument, concert pitch, start, duration.\nexport const palette = ' +
    JSON.stringify(map) +
    '\n',
)
console.log(map.length, start)
