import { inProject } from './fold-paths.mjs'
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { out, start } from './browser.mjs'
import { setTimeout as wait } from 'node:timers/promises'
const dir = path.join(out, 'fold', 'verification')
if (!inProject(dir)) throw Error('请检查项目目录')
fs.mkdirSync(dir, { recursive: true })
if (!inProject(fs.realpathSync(dir)) || fs.statfsSync(dir).bsize * fs.statfsSync(dir).bavail < 1e9)
  throw Error('请检查输出目录')
for (const k of ['TEMP', 'TMP', 'TMPDIR']) process.env[k] = dir
const html = process.argv[2] || 'index.html'
const file = path.resolve('dist', html),
  url = pathToFileURL(file).href
const { ctx, page: p } = await start(800, 460, '?shoot', html)
const report = { html },
  errors = []
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 200))
})
p.on('pageerror', (e) => errors.push(e.message))
p.on('request', (r) => {
  if (/^https?:/.test(r.url())) errors.push(r.url().slice(0, 140))
})
try {
  await ctx.setOffline(true)
  await p.reload()
  await p.waitForFunction(() => !!window.showCity)
  const first = path.join(dir, 'first-check.jpg')
  await p.screenshot({ path: first, type: 'jpeg', quality: 94 })
  assert(inProject(fs.realpathSync(first)) && fs.statSync(first).size > 12000)
  const shots = await p.evaluate(() => {
    const { s, single, blend } = window.showCity
    s.resize(512, 320, 1)
    const c = document.createElement('canvas')
    c.width = 120
    c.height = 84
    const g = c.getContext('2d', { willReadFrequently: true })
    const source = document.querySelector('#stage')
    const gl = source.getContext('webgl2')
    let n = 0
    const render = (t, weights, options = {}) => {
      s.draw(t, weights, { cx: 0.5, cy: 0.5, ...options })
      const state = s.inspect()
      if (state.figures !== 1 || state.bones !== 23 || JSON.stringify(state.sectors).includes('null'))
        throw Error('Invalid geometry ' + n)
      const err = gl.getError()
      if (err !== gl.NO_ERROR) throw Error('WebGL error ' + err)
      n++
      g.drawImage(source, 0, 0, 120, 84)
      const d = g.getImageData(0, 0, 120, 84).data
      let sum = 0,
        sq = 0,
        key = 2166136261
      for (let j = 0; j < d.length; j += 4) {
        const v = (d[j] + d[j + 1] * 2 + d[j + 2]) * 0.25
        sum += v
        sq += v * v
        key = Math.imul(key ^ (d[j] + d[j + 1] * 256 + d[j + 2] * 65536), 16777619) >>> 0
      }
      const mean = sum / 10080,
        sd = Math.sqrt(sq / 10080 - mean * mean)
      if (sd < 4.2 || mean < 4 || mean > 249)
        throw Error('Blank frame ' + n + ' brightness=' + mean + ' sd=' + sd)
      return key
    }
    const ref = render(2.335, single(0, 0))
    const all = [],
      mid = new Set()
    for (let i = 0; i < 12; i++) {
      const key = render(2.335, single(i))
      all.push(key)
      for (const level of [0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875])
        mid.add(render(2.335, single(i, level)))
      const after = render(2.335, single(i, 0))
      if (after !== ref) throw Error('Zero strength not restored for ' + i + ' ' + ref + ' / ' + after)
      for (const turn of [0, Math.PI / 2, Math.PI, Math.PI * 1.5])
        render(2.335 + i * 0.194, single(i), { near: 1, bust: 3.781, look: 1.347, turn })
    }
    let pairs = 0
    for (let a = 0; a < 12; a++)
      for (let b = 0; b < 12; b++)
        if (a !== b) {
          render(pairs * 0.0611, blend(single(a), single(b), 0.427), {
            turn: 0.62 * Math.sin(pairs),
            el: 0.45,
          })
          pairs++
        }
    const repeated = all.map((key, i) => key === render(2.335, single(i)))
    return { frames: n, distinct: new Set(all).size, distinctSteps: mid.size, pairs, neutral: ref, repeated }
  })
  assert.equal(shots.distinct, 12)
  assert.equal(shots.pairs, 132)
  assert.equal(shots.distinctSteps, 84)
  assert(shots.repeated.every(Boolean))
  report.render = shots
  console.log(shots)
  await p.goto(url + '?inspect')
  await p.waitForFunction(() => !!window.inspectCity)
  const cdp = await ctx.newCDPSession(p)
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 2.75,
    mobile: true,
  })
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
  await p.waitForFunction(() => innerWidth === 390 && devicePixelRatio === 2.75)
  const clip = async (name) => {
    const state = await p.evaluate(() => [innerWidth, innerHeight, devicePixelRatio])
    const { data } = await cdp.send('Page.captureScreenshot', {
      format: 'jpeg',
      quality: 94,
      fromSurface: true,
    })
    fs.writeFileSync(path.join(dir, 'phone-' + name + '.jpg'), Buffer.from(data, 'base64'))
    assert.deepEqual(await p.evaluate(() => [innerWidth, innerHeight, devicePixelRatio]), state)
  }
  await p.waitForFunction(() => window.inspectCity().intro > 0.3)
  await clip('start')
  await p.waitForFunction(() => window.inspectCity().intro >= 3.79)
  await clip('open')
  const device = await p.evaluate(() => {
    const s = window.inspectCity(),
      c = document.querySelector('#stage')
    return {
      dpr: devicePixelRatio,
      view: [innerWidth, innerHeight],
      pixels: [c.width, c.height],
      figures: s.figures,
      auto: s.auto,
    }
  })
  assert.equal(device.figures, 1)
  assert.equal(device.dpr, 2.75)
  assert(device.auto)
  assert(device.pixels[0] * device.pixels[1] < 1360000)
  report.phone = device
  console.log(device)
  const point = await p.locator('button[data-index="11"]').boundingBox()
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: point.x + point.width * 0.5, y: point.y + point.height * 0.5, id: 0 }],
  })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await p.waitForFunction(() => window.inspectCity().index === 11 && window.inspectCity().transition === 1)
  await clip('hope')
  // Verify orientation changes cannot leave a stale drawing buffer.
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 844,
    height: 390,
    deviceScaleFactor: 2.75,
    mobile: true,
  })
  await p.waitForFunction(
    () =>
      innerWidth === 844 &&
      devicePixelRatio === 2.75 &&
      document.querySelector('#stage').width > document.querySelector('#stage').height,
  )
  await wait(180)
  await clip('rotate')
  await cdp.send('Emulation.clearDeviceMetricsOverride')
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false })
  await p.setViewportSize({ width: 1440, height: 850 })
  await p.goto(url + '?inspect')
  await p.waitForFunction(() => !!window.inspectCity)
  await p.locator('button[data-index="1"]').click()
  await p.waitForFunction(() => window.inspectCity().intro >= 3.79 && window.inspectCity().transition === 1)
  const stopped = await p.evaluate(() => window.inspectCity())
  assert.equal(stopped.auto, false)
  assert.equal(stopped.figures, 1)
  assert.equal(stopped.index, 1)
  await p.keyboard.press('z')
  await p.waitForFunction(() => window.inspectCity().nearWeight === 1)
  await p.keyboard.press('h')
  await p.waitForFunction(() => window.inspectCity().cleanWeight === 1)
  await p.mouse.move(0, 0)
  await p.screenshot({ type: 'jpeg', quality: 97, path: path.join(dir, 'follow.jpg') })
  assert.deepEqual(errors, [])
  console.log('PASS')
  report.ok = true
} finally {
  fs.writeFileSync(path.join(dir, 'check.json'), JSON.stringify({ ...report, errors }, null, 2))
  await ctx.close()
}
