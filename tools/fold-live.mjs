import { inProject, ffmpeg } from './fold-paths.mjs'
import { start, out } from './browser.mjs'
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'

const [mode = 'test', html = '心中之城.html'] = process.argv.slice(2)
const render = mode === 'render',
  hz = 30,
  frames = 1080
const dir = path.join(out, 'fold'),
  target = path.join(dir, render ? 'print-live' : 'live-check')
if (!inProject(dir)) throw Error('请检查项目目录')
fs.mkdirSync(target, { recursive: true })
if (!inProject(fs.realpathSync(target)) || fs.statfsSync(dir).bavail * fs.statfsSync(dir).bsize < 3e9)
  throw Error('工作目录空间不足')
for (const k of ['TEMP', 'TMP', 'TMPDIR']) process.env[k] = dir
const ff = ffmpeg
const { ctx, page: p } = await start(1440, 850, '?inspect', html)
const events = [
  [12, 'music'],
  [129, 1],
  [311, 5],
  [408, 7],
  [504, 'z'],
  [575, 'z'],
  [616, 8],
  [753, 'r'],
  [779, 9],
  [861, 10],
  [959, 11],
]
const samples = new Set([
  0, 19, 36, 48, 59, 68, 83, 104, 124, 161, 201, 234, 248, 288, 342, 389, 444, 486, 524, 547, 566, 612, 659,
  703, 744, 777, 851, 921, 980, 1035, 1077,
])
const report = [],
  cues = [],
  problems = []
const smooth = (t) => t * t * (3 - 2 * t)
p.on('pageerror', (err) => problems.push(err.message))
p.on('console', (msg) => {
  if (msg.type() === 'error') problems.push(msg.text().slice(0, 128))
})
try {
  await ctx.setOffline(true)
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  const origin = Date.parse('2026-12-14T00:00:00Z')
  await p.clock.install({ time: new Date(origin) })
  await p.clock.pauseAt(new Date(origin + 2800))
  // Render the genuine DOM and WebGL canvas on the same video timebase.
  // Only the tap highlight is added for the audience.
  await p.addInitScript(() => {
    const frames = new Map()
    let count = 0
    window.requestAnimationFrame = (f) => {
      const id = ++count
      frames.set(id, f)
      return id
    }
    window.cancelAnimationFrame = (id) => frames.delete(id)
    window.videoTick = (t) => {
      const current = Array.from(frames.values())
      frames.clear()
      for (const fn of current) fn(t)
      for (const a of document.getAnimations()) {
        if (!a.managed) {
          a.managed = true
          a.born = t
          a.pause()
        }
        a.currentTime = t - a.born
      }
    }
  })
  await p.reload()
  for (let j = 0; j < 150 && !(await p.evaluate(() => !!window.inspectCity)); j++) await delay(50)
  assert.equal(await p.evaluate(() => window.inspectCity().figures), 1)
  const rects = await p.evaluate(() => {
    const mark = document.createElement('div')
    mark.id = 'tap-highlight'
    mark.style =
      'border:2px solid #fff0c6;border-radius:50%;width:24px;height:24px;z-index:7;position:absolute;pointer-events:none;box-shadow:0 0 0 1px #a5662b,0 0 17px #ffc05688;opacity:0'
    document.body.append(mark)
    return Object.fromEntries(
      [...document.querySelectorAll('[data-index],[data-a],#strength')].map((el) => {
        const r = el.getBoundingClientRect()
        return [
          el.dataset.index ?? el.dataset.a ?? 'strength',
          { x: r.x + r.width / 2, y: r.y + r.height / 2, width: r.width },
        ]
      }),
    )
  })
  let prev = 0,
    idx = 0,
    ripple = null,
    current = '',
    drag = false,
    x = 0,
    y = 0
  const mouse = async (u, v) => {
    x = u
    y = v
    await p.mouse.move(x, y)
  }
  const t0 = Date.now()
  for (let frame = 0; frame < frames; frame++) {
    const now = Math.round((frame * 1000) / hz)
    await p.clock.runFor(now - prev)
    prev = now
    const action = events.find((e) => e[0] === frame)?.[1]
    if (action != null) {
      if (action === 'z') {
        const { x, y } = rects.focus
        await p.mouse.click(x, y)
        ripple = [x, y, frame]
        await p.mouse.move(3, 3)
      } else if (action === 'r') {
        const { x, y } = await p.evaluate(() => {
          const b = document.querySelector('[data-a=home]').getBoundingClientRect()
          return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
        })
        await p.mouse.click(x, y)
        ripple = [x, y, frame]
        await p.mouse.move(3, 3)
      } else {
        if (typeof action === 'number') idx = action
        const { x, y } = rects[action]
        await p.mouse.click(x, y)
        ripple = [x, y, frame]
        await p.mouse.move(3, 3)
      }
    }
    if (frame >= 212 && frame <= 285) {
      const r = rects.strength
      const u = frame <= 248 ? (frame - 212) / 36 : (285 - frame) / 37
      await mouse(r.x + (r.width / 2 - 4) * (1 - 1.762 * smooth(u)), r.y)
      if (frame === 212) {
        await p.mouse.down()
        drag = true
      }
      if (frame === 285) {
        await p.mouse.up()
        drag = false
        await p.mouse.move(2, 2)
      }
      ripple = [x, y, frame]
    }
    if (frame >= 693 && frame <= 737) {
      const u = smooth((frame - 693) / 44)
      await mouse(931 - 178 * u, 310 + 48 * u)
      if (frame === 693) {
        await p.mouse.down()
        drag = true
      }
      if (frame === 737) {
        await p.mouse.up()
        drag = false
        await p.mouse.move(1, 1)
      }
      ripple = [x, y, frame]
    }
    const s = await p.evaluate(
      ([t, r, frame, drag]) => {
        window.videoTick(t)
        const mark = document.querySelector('#tap-highlight')
        if (r) {
          const [x, y, start] = r
          mark.style.left = x - 12 + 'px'
          mark.style.top = y - 12 + 'px'
          const f = (frame - start) / 16
          mark.style.transform = 'scale(' + (drag ? 0.896 : 1.07 + f * 1.76) + ')'
          mark.style.opacity = String(Math.max(0, 0.964 - f))
        }
        const { index, figures, bones, time, level, music, near, H, transition, weights, intro } =
          window.inspectCity()
        return { index, figures, bones, time, level, music, near, H, transition, weights, intro }
      },
      [now, ripple, frame, drag],
    )
    assert.deepEqual(problems, [])
    assert.equal(s.index, idx, 'index at ' + frame)
    assert.equal(s.figures, 1)
    assert.equal(s.bones, 23)
    assert(Math.abs(s.time - frame / hz) < 0.002, 'time drift ' + frame)
    if (frame === 550) assert.equal(s.near, true)
    if (frame === 613) assert.equal(s.near, false)
    if (frame === 248) assert.ok(s.level < 17)
    if (frame === 289) assert.equal(s.level, 100)
    if (s.music && current !== s.index + '/' + s.level) {
      current = s.index + '/' + s.level
      cues.push({ when: frame / hz, i: s.index, level: s.level })
    }
    if (render || samples.has(frame)) {
      const file = path.join(target, 'f' + String(frame).padStart(4, '0') + '.jpg')
      await p.screenshot({ type: 'jpeg', quality: 96, path: file, timeout: 15000 })
      if (!frame) {
        assert(inProject(fs.realpathSync(file)) && fs.statSync(file).size > 85000)
        console.log('First frame checked', file)
      }
      report.push({ n: frame, ...s })
    }
    if (frame % 120 === 119)
      console.log(frame + 1, ((Date.now() - t0) / 1000).toFixed(1) + 's', s.index, s.level)
  }
  assert.ok(cues.length >= 60)
  assert.equal(report.at(-1).level, 100)
  const raw = path.join(dir, 'live.s16')
  const N = await p.evaluate(
    async ({ cues, length }) => {
      const b = await window.bounceCity(length, cues)
      const L = b.getChannelData(0),
        R = b.getChannelData(1),
        n = b.length
      const data = new Int16Array(2 * n)
      const to16 = (q) => Math.round(Math.max(-1, Math.min(1, q)) * 32767)
      for (let i = 0; i < n; i++) {
        data[2 * i] = to16(L[i])
        data[2 * i + 1] = to16(R[i])
      }
      window.bounced = new Uint8Array(data.buffer)
      return window.bounced.length
    },
    { cues, length: frames / hz },
  )
  const fd = fs.openSync(raw, 'w')
  for (let i = 0; i < N; i += 240000) {
    const d = await p.evaluate((i) => {
      let buf = ''
      for (let j = i; j < Math.min(i + 240000, window.bounced.length); j += 12000)
        buf += String.fromCharCode(...window.bounced.subarray(j, j + 12000))
      return btoa(buf)
    }, i)
    fs.writeSync(fd, Buffer.from(d, 'base64'))
  }
  fs.closeSync(fd)
  assert.equal(fs.statSync(raw).size, (frames / hz) * 48000 * 4)
  execFileSync(
    ff,
    [
      '-v',
      'error',
      '-nostdin',
      '-y',
      '-f',
      's16le',
      '-ar',
      '48000',
      '-ac',
      '2',
      '-i',
      raw,
      '-c:a',
      'pcm_s24le',
      path.join(dir, '漫步.wav'),
    ],
    { windowsHide: true },
  )
  fs.writeFileSync(path.join(target, 'stats.json'), JSON.stringify({ cues, report }, null, 2))
  console.log('PASS', report.length, cues.length, N)
} finally {
  await ctx.close()
}
