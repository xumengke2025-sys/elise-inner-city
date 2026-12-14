import { inProject } from './fold-paths.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { start, out } from './browser.mjs'
import { moods } from '../src/fold/feelings.js'
import { pathToFileURL } from 'node:url'
const dir = path.join(out, 'fold', 'verification')
if (!inProject(dir)) throw Error('请在项目根目录运行')
fs.mkdirSync(dir, { recursive: true })
if (!inProject(fs.realpathSync(dir)) || fs.statfsSync(dir).bavail * fs.statfsSync(dir).bsize < 600e6)
  throw Error('工作目录空间不足')
for (const key of ['TEMP', 'TMP', 'TMPDIR']) process.env[key] = dir
const html = process.argv[2] || '心中之城.html'
const url = pathToFileURL(path.resolve('dist', html)).href
const { ctx, page: p } = await start(1440, 850, '?inspect&paused', html)
const errors = [],
  report = { html, errors, moods: {}, devices: [] }
p.setDefaultTimeout(17000)
p.on('pageerror', (x) => errors.push(x.message))
p.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text().slice(0, 200))
})
p.on('requestfailed', (r) => errors.push(r.url().slice(0, 140)))
p.on('request', (r) => {
  if (/^https?:/.test(r.url())) errors.push('External request ' + r.url().slice(0, 140))
})
const click = (a) => p.locator('[data-a="' + a + '"]').click()
const key = (a) => p.keyboard.press(a)
const get = () => p.evaluate(() => window.inspectCity())
async function expect(params = {}) {
  const { s, pressed, title, line, notice } = await p.evaluate(() => ({
    s: window.inspectCity(),
    title: document.querySelector('h2').textContent,
    line: document.querySelector('#line').textContent,
    pressed: Array.from(
      document.querySelectorAll('button[data-index][aria-pressed=true]'),
      (b) => +b.dataset.index,
    ),
    notice: !document.querySelector('#notice').hidden,
  }))
  for (const [k, v] of Object.entries({ figures: 1, bones: 23, ...params }))
    assert.deepEqual(s[k], v, k + ' t=' + s.time)
  assert.equal(title, moods[s.index].name)
  assert.equal(line, moods[s.index].line)
  assert.deepEqual(pressed, [s.index])
  assert.equal(notice, false)
  assert.ok(s.sectors.length === 8 && s.triangles >= 80000 && s.draws > 0)
  assert(!JSON.stringify(s.sectors).includes('null'))
  assert(s.point.every(Number.isFinite) && s.weights.every((n) => n >= 0 && n <= 1))
  assert(s.weights.reduce((a, b) => a + b, 0) < 1.000001)
  return s
}
async function shot(name) {
  const file = path.join(dir, name + '.jpg')
  await p.screenshot({ path: file, type: 'jpeg', quality: 94 })
  assert(inProject(fs.realpathSync(file)) && fs.statSync(file).size > 9500)
  if (name === 'welcome') console.log('First frame verified', file)
}
async function settle() {
  await p.waitForFunction(() => window.inspectCity().transition === 1)
}
const control = (i) => p.locator('button[data-index="' + i + '"]')
const select = async (i) => {
  await control(i).click()
  await p.mouse.move(0, 0)
}
async function strength(percent) {
  await p.evaluate((n) => {
    const s = document.querySelector('#strength')
    s.value = n
    s.dispatchEvent(new Event('input', { bubbles: true }))
  }, percent)
  await settle()
  const s = await expect({ level: percent, auto: false })
  assert(Math.abs(s.weights[s.index] - percent * 0.01) < 1e-5)
  return s
}
async function dimensions(width, height) {
  await p.setViewportSize({ width, height })
  await p.waitForTimeout(210)
  const tests = await p.evaluate(() => {
    const $ = (s) => document.querySelector(s),
      box = (o) => o.getBoundingClientRect()
    const inside = (el) => {
      const { left, right, top, bottom, x, y, width, height } = box(el)
      return (
        left >= 0 &&
        top >= 0 &&
        right <= innerWidth + 1 &&
        bottom <= innerHeight + 1 &&
        el.contains(document.elementFromPoint(x + width / 2, y + height / 2))
      )
    }
    const issue = Array.from(document.querySelectorAll('#tools button, #moods button, #strength'))
      .filter((el) => box(el).width && (!inside(el) || getComputedStyle(el).visibility === 'hidden'))
      .map((b) => b.outerHTML.slice(0, 68))
    const control = box($('#scale')),
      footer = box($('#staff')),
      title = box($('header')),
      tools = box($('#tools')),
      line = box($('#scale .line')),
      out = box($('output'))
    return {
      issue,
      titleGap: tools.left - title.right,
      gap: footer.top - control.bottom,
      tick: out.left - line.right,
    }
  })
  console.log('geometry', width, height, JSON.stringify(tests))
  report.devices.push({ width, height, ...tests })
  assert.deepEqual(tests.issue, [])
  assert.ok(tests.titleGap >= 0 && tests.gap >= -2 && tests.tick >= 8)
}
async function perf() {
  const sample = await p.evaluate(
    () =>
      new Promise((resolve) => {
        const dt = []
        let prev
        function step(t) {
          if (prev) dt.push(t - prev)
          prev = t
          if (dt.length < 80) requestAnimationFrame(step)
          else {
            const gl = document.querySelector('canvas').getContext('webgl2')
            resolve({
              meanFps: Math.round((dt.length * 10000) / dt.reduce((a, b) => a + b, 0)) / 10,
              p95: dt.sort((a, b) => a - b)[75],
              gpu: gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
            })
          }
        }
        requestAnimationFrame(step)
      }),
  )
  console.log('frame pacing', sample)
  report.performance = sample
}
try {
  await ctx.setOffline(true)
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await p.reload()
  await p.waitForFunction(() => !!window.inspectCity)
  const init = await expect({ index: 0, paused: true, time: 0 })
  await shot('welcome')
  await p.waitForTimeout(235)
  await expect({ time: init.time })
  await click('music')
  await p.waitForFunction(() => window.inspectCity().audio.sampled && window.inspectCity().audio.voices > 0)
  const shapes = new Set()
  let neutral
  for (let i = 0; i < 12; i++) {
    if (i !== 0) await select(i)
    await settle()
    const full = await expect({ index: i, level: 100, time: 0, paused: true, transition: 1 })
    assert.equal(full.audio.index, i)
    shapes.add(JSON.stringify(full.sectors))
    report.moods[moods[i].name] = { batches: full.draws, triangles: full.triangles }
    await shot('mood-' + i)
    for (const x of [75, 50, 25, 0]) {
      const u = await strength(x)
      assert.equal(u.audio.amount, x / 100)
      if (x === 0) {
        if (!neutral) neutral = u.sectors
        assert.deepEqual(neutral, u.sectors)
      } else assert.notDeepEqual(full.sectors, u.sectors)
    }
    console.log('tested', i, moods[i].name)
  }
  assert.equal(shapes.size, 12)
  await key('ArrowRight')
  await expect({ index: 0, level: 100 })
  await click('prev')
  await expect({ index: 11 })
  await p.waitForTimeout(225)
  const prev = await get()
  await p.evaluate(() => document.querySelector('[data-index="1"]').click())
  const ch = await get()
  assert.ok(Math.max(...ch.weights.map((a, i) => Math.abs(a - prev.weights[i]))) < 0.081)
  await p.evaluate(() => {
    for (let i = 0; i < 42; i++) document.querySelector('[data-index="' + (i % 12) + '"]').click()
  })
  await settle()
  await expect({ index: 5 })
  await click('music')
  await p.waitForTimeout(530)
  assert.equal((await get()).audio.active, 0)
  await key('m')
  await key('m')
  await key('m')
  await p.waitForTimeout(360)
  assert.equal((await get()).audio.timer, true)
  await key('m')
  await expect({ music: false })
  const x = await p.locator('#strength').boundingBox()
  await p.mouse.move(x.x + x.width - 5, x.y + x.height * 0.55)
  await p.mouse.down()
  await p.mouse.move(x.x + 4, x.y + x.height * 0.55, { steps: 14 })
  await p.mouse.up()
  await settle()
  await expect({ level: 0 })
  await key('End')
  await settle()
  await expect({ level: 100 })
  await key('ArrowLeft')
  await settle()
  await expect({ level: 99 })
  await key('End')
  await p.mouse.move(440, 240)
  await p.mouse.down()
  await p.mouse.move(784, 315, { steps: 10 })
  await p.mouse.up()
  await p.mouse.wheel(0, 233)
  await p.waitForTimeout(148)
  let adj = await get()
  assert.ok(adj.travel < -0.7 && adj.zoom > 1.01)
  await click('home')
  await expect({ travel: 0, pitch: 0, zoom: 1 })
  await key('z')
  await p.waitForFunction(() => window.inspectCity().nearWeight === 1)
  await expect({ near: true })
  await key('h')
  await p.waitForFunction(() => window.inspectCity().cleanWeight === 1)
  await expect({ clean: true })
  await key('Escape')
  await key('Escape')
  await p.waitForFunction(() => window.inspectCity().nearWeight === 0)
  await expect({ near: false, clean: false })
  await select(0)
  await settle()
  await p.mouse.click(830, 375)
  await expect({ near: true })
  await p.waitForTimeout(520)
  await p.mouse.dblclick(568, 388)
  await expect({ near: false })
  await p.mouse.move(0, 0)
  await p.waitForTimeout(800)
  await key('Space')
  await expect({ paused: false })
  await perf()
  const a = await get()
  assert.ok(a.time > 0)
  await key('Space')
  await p.waitForTimeout(160)
  await expect({ paused: true })
  const cd = await ctx.newCDPSession(p)
  await cd.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
  const touch = (type, points) =>
    cd.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: points.map(([x, y], id) => ({ x, y, id, radiusX: 2, radiusY: 2, force: 0.7 })),
    })
  const tap = async (x, y) => {
    await touch('touchStart', [[x, y]])
    await touch('touchEnd', [])
    await p.waitForTimeout(150)
  }
  for (const size of [
    [1366, 768],
    [1024, 768],
    [880, 819],
    [820, 1180],
    [430, 932],
    [390, 844],
    [360, 740],
    [320, 568],
    [667, 375],
    [390, 844],
  ]) {
    await dimensions(...size)
    await shot(size.join('x'))
  }
  const b = await control(8).boundingBox()
  await tap(b.x + b.width * 0.5, b.y + b.height * 0.5)
  await settle()
  await expect({ index: 8 })
  await touch('touchStart', [
    [123, 200],
    [264, 200],
  ])
  await touch('touchMove', [
    [86, 210],
    [303, 210],
  ])
  await touch('touchEnd', [])
  await p.waitForTimeout(213)
  const after = await get()
  assert(after.zoom < 0.8)
  await dimensions(320, 568)
  await shot('touch')
  await key('r')
  await cd.send('Emulation.setTouchEmulationEnabled', { enabled: false })
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.goto(url + '?inspect&m=3')
  await p.waitForFunction(() => !!window.inspectCity)
  await expect({ paused: true, auto: false, index: 3 })
  await select(4)
  await p.waitForTimeout(100)
  await expect({ index: 4, transition: 1, paused: true })
  await key('z')
  await p.waitForTimeout(110)
  await expect({ nearWeight: 1 })
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await p.setViewportSize({ width: 790, height: 480 })
  await p.goto(url + '?inspect')
  await p.waitForFunction(() => !!window.inspectCity)
  await expect({ auto: true, paused: false })
  const loop = [0]
  for (let i = 1; i <= 12; i++) {
    await p.waitForFunction((i) => window.inspectCity().index === i, i % 12, { timeout: 35000 })
    await settle()
    loop.push((await expect({ index: i % 12 })).index)
    console.log('auto', loop.at(-1))
  }
  report.loop = loop
  await select(2)
  await expect({ auto: false })
  assert.deepEqual(errors, [])
  console.log('PASS')
  report.passed = true
} finally {
  fs.writeFileSync(path.join(dir, 'test.json'), JSON.stringify(report, null, 2))
  await ctx.close()
}
