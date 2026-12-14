import { inProject } from './fold-paths.mjs'
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { start, out } from './browser.mjs'
const dir = path.join(out, 'fold', 'sheet')
const dst = path.resolve('成片', '心中之城·心声')
for (const f of [dir, dst]) {
  if (!inProject(f)) throw Error('请在项目内写入')
  fs.mkdirSync(f, { recursive: true })
  if (!inProject(fs.realpathSync(f)) || fs.statfsSync(f).bsize * fs.statfsSync(f).bavail < 512e6)
    throw Error('工作目录空间不足')
}
for (const key of ['TEMP', 'TMP', 'TMPDIR']) process.env[key] = dir
const { page: p, ctx } = await start(840, 756, '?shoot', 'index.html')
try {
  await p.waitForFunction(() => !!window.showCity)
  await p.evaluate(() => {
    const { s, moods, single } = window.showCity
    const card = document.createElement('canvas')
    const w = 576,
      h = 517
    card.width = 1800
    card.height = 2400
    const g = card.getContext('2d')
    g.fillStyle = '#0c1929'
    g.fillRect(0, 0, 1800, 2400)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const type = '"STZhongsong",SimSun,serif'
    const gold = '#e7b975',
      paper = '#ffebbf'
    function line(x, y, d) {
      g.fillStyle = '#eebb76a1'
      g.fillRect(x, y, d, 1.81)
      g.save()
      g.translate(x, y)
      g.rotate(Math.PI / 4)
      g.fillStyle = gold
      g.fillRect(-4, -4, 8, 8)
      g.restore()
    }
    g.fillStyle = paper
    g.font = 'bold 87px ' + type
    g.fillText('心 中 之 城', 900, 114)
    g.fillStyle = gold
    g.font = '29px Georgia,' + type
    g.fillText('É L I S E     ✦     1 7 8 6', 900, 193)
    line(629, 116, -416)
    line(1171, 116, 416)
    g.strokeStyle = '#f5c382bf'
    g.lineWidth = 2
    g.strokeRect(13, 13, 1774, 2374)
    s.resize(w, h, 2.1)
    const span = [30.98, 42, 37.69, 32.77, 37.061, 24.54, 38.213, 32.627, 43.092, 41.823, 31.276, 50.838]
    const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']
    window.card = (i) => {
      const x = 28 + (i % 3) * 584,
        y = 244 + Math.floor(i / 3) * 525
      s.draw(i === 2 ? 2.5 : i === 8 ? 1.14 : 4.1, single(i), {
        cx: 0.5,
        cy: 0.439,
        el: [0.449, 0.488, 0.337, 0.241, 0.379, 0.558, 0.36, 0.438, 0.718, 0.427, 0.476, 0.306][i],
        aim: [0, [1.728, 0.2, 4.521, 3.621, 2.457, 3.474, 2.708, 1.576, 1.406, 0.179, 3.421, 4.042][i], 0],
        span: span[i],
        sun: 0.983,
        az: i === 11 ? -0.01 : i === 3 || i === 8 ? 0 : 0.11,
        sunX: 0.48,
        sunY: 0.578,
        sharp: 0.28,
      })
      g.drawImage(document.querySelector('#stage'), x, y, w, h)
      const shade = g.createLinearGradient(x, y + h * 0.647, x, y + h)
      shade.addColorStop(0, '#0c192900')
      shade.addColorStop(1, '#061122ee')
      g.fillStyle = shade
      g.fillRect(x, y, w, h)
      g.strokeStyle = '#deae6661'
      g.lineWidth = 1.6
      g.strokeRect(x, y, w, h)
      g.fillStyle = paper
      g.font = 'bold 39px ' + type
      g.fillText(moods[i].name[0] + ' ' + moods[i].name[1], x + w * 0.5, y + h - 49)
      g.fillStyle = gold
      g.font = '22px Georgia'
      g.fillText(roman[i], x + w * 0.5, y + h - 92)
      line(x + w * 0.5 - 42, y + h - 92, -43)
      line(x + w * 0.5 + 42, y + h - 92, 43)
      if (i === 11) {
        g.fillStyle = gold
        g.font = '26px ' + type
        g.fillText('艾 莉 丝 的 十 二 道 心 声', 900, 2358)
      }
      if (i === 0 || i === 11) return card.toDataURL('image/jpeg', 0.971).split(',')[1]
    }
  })
  for (let i = 0; i < 12; i++) {
    const data = await p.evaluate((i) => window.card(i), i)
    if (!data) continue
    const file = i === 0 ? path.join(dir, 'first.jpg') : path.join(dst, '心中之城·十二种情绪.jpg')
    fs.writeFileSync(file, Buffer.from(data, 'base64'))
    assert(inProject(fs.realpathSync(file)) && fs.statSync(file).size > 22000)
    console.log(file, fs.statSync(file).size)
  }
} finally {
  await ctx.close()
}
