import { inProject } from './fold-paths.mjs'
import { fps, frames, scenes, at } from './fold-story.mjs'
import { setup } from './fold-print.mjs'
import { out, start } from './browser.mjs'
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'

const [mode = 'preview', format = 'v', subset = '', name = '', ss = '1.24', samples = '0'] =
  process.argv.slice(2)
const full = mode === 'render',
  cover = mode === 'cover',
  wide = format === 'h'
const gallery = mode === 'preview'
const short = gallery ? 324 : 1080,
  long = (short * 16) / 9
const width = wide ? long : short,
  height = wide ? short : long
const base = path.join(out, 'fold')
const dir = path.join(base, name || mode + '-' + format)
if (!inProject(dir) || !dir.startsWith(base + path.sep)) throw Error('请在 项目目录运行')
fs.mkdirSync(dir, { recursive: true })
const room = () => fs.statfsSync(dir).bsize * fs.statfsSync(dir).bavail
if (!inProject(fs.realpathSync(dir)) || room() < (full ? 6e9 : 6e8)) throw Error('工作目录空间不足')
for (const k of ['TMP', 'TEMP', 'TMPDIR']) process.env[k] = dir
const fmt = (n) => String(n).padStart(4, '0')
const file = (n) => path.join(dir, (full ? 'f' : 'p') + fmt(n) + '.jpg')
const { ctx, page: p } = await start(width, height, '?shoot', '心中之城.html')
const errors = []
p.on('pageerror', (m) => errors.push(String(m)))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 300))
})
try {
  await p.waitForFunction(() => !!window.showCity, null, { timeout: 14000 })
  await p.evaluate(setup, { width, height, ratio: gallery ? 1.42 : +ss, preview: gallery })
  const report = []
  const gen = async (n) => {
    const point = at(n, wide)
    const times = [point]
    if (full) {
      const count = +samples || ([1, 5, 7, 10, 14, 17, 19, 21, 22, 23, 26, 29].includes(point.shot) ? 2 : 3)
      const { start, end } = scenes[point.shot]
      for (let j = 1; j < count; j++)
        times.push(at(Math.max(start, Math.min(end - 0.005, n + (0.54 * j) / count)), wide))
    }
    const { frame, ...r } = await p.evaluate(([q, opt]) => window.shootFold(q, opt), [times, mode])
    assert.equal(r.figures, 1)
    assert(r.aim.every(Number.isFinite))
    assert.deepEqual(errors, [])
    const buf = Buffer.from(frame, 'base64')
    fs.writeFileSync(file(n), buf)
    assert(inProject(fs.realpathSync(file(n))) && buf.length > 2500, 'invalid JPEG ' + file(n))
    if (!report.length) console.log('First frame checked', file(n), buf.length)
    report.push({ n, shot: point.shot, ...r, bytes: buf.length })
  }
  const select =
    subset && subset !== 'all'
      ? subset.split(',').flatMap((a) => {
          if (!a.includes('-')) return [+a]
          const [first, last, step = 1] = a.split('-').map(Number)
          return Array.from({ length: 1 + Math.floor((last - first) / step) }, (_, i) => first + i * step)
        })
      : full
        ? Array.from({ length: frames }, (_, i) => i)
        : cover
          ? [1660, 1697, 1731, 1770]
          : scenes.flatMap(({ start, end }) => [start + 1, Math.floor((start + end) / 2), end - 2])
  const t = Date.now()
  for (let j = 0; j < select.length; j++) {
    const n = select[j]
    await gen(n)
    if ((j + 1) % 60 === 0 || (!full && j % 18 === 17)) {
      if (room() < 800e6) throw Error('请检查输出目录空间')
      console.log(j + 1 + '/' + select.length, 'frame', n, 'seconds', ((Date.now() - t) / 1000).toFixed(1))
    }
  }
  fs.writeFileSync(
    path.join(dir, subset && subset !== 'all' ? 'selection.json' : 'stats.json'),
    JSON.stringify({ format, width, height, fps, frames, report }, null, 2),
  )
  console.log('PASS', report.length, 'frames')
} finally {
  await ctx.close()
}
