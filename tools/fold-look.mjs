import { inProject } from './fold-paths.mjs'
import { start, out } from './browser.mjs'
import path from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const dir = path.join(out, 'fold')
if (!inProject(fs.realpathSync(dir)) || fs.statfsSync(dir).bavail * fs.statfsSync(dir).bsize < 500e6)
  throw Error('请检查项目目录')
const { page: p, ctx } = await start(1440, 850, '?inspect&paused', '心中之城.html')
p.setDefaultTimeout(8500)
const shot = async (key) => {
  const f = path.join(dir, 'ui-' + key + '.jpg')
  await p.screenshot({ path: f, quality: 94 })
  assert(inProject(fs.realpathSync(f)) && fs.statSync(f).size > 18000)
  const { figures, index, time, draws, H, angle } = await p.evaluate(() => window.inspectCity())
  console.log('frame', f, figures, index, time, draws, H, angle)
  assert.equal(figures, 1)
}
try {
  await p.waitForFunction(() => !!window.inspectCity)
  await shot('home')
  const ids = process.argv.slice(2)
  for (const cmd of ids.length ? ids : ['1', '8', '390x844', '320x568', '667x375', '1366x740', 'z']) {
    if (cmd.includes('x')) {
      const [width, height] = cmd.split('x').map(Number)
      await p.setViewportSize({ width, height })
      await p.waitForTimeout(340)
    } else if (!isNaN(+cmd)) {
      await p.locator('[data-index="' + cmd + '"]').click()
      await p.mouse.move(2, 2)
      await p.waitForFunction(() => window.inspectCity().transition === 1)
    } else {
      await p.keyboard.press(cmd)
      await p.waitForTimeout(1660)
    }
    await shot(cmd)
  }
} finally {
  await ctx.close()
}
