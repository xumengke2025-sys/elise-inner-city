import { inProject } from './fold-paths.mjs'
import { start, out } from './browser.mjs'
import path from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const dir = path.join(out, 'fold', 'covers'),
  dest = path.resolve('成片', '心中之城·心声')
if (!inProject(dir) || !inProject(dest)) throw Error('请在项目内录制')
for (const d of [dir, dest]) {
  fs.mkdirSync(d, { recursive: true })
  if (!inProject(fs.realpathSync(d)) || fs.statfsSync(d).bavail * fs.statfsSync(d).bsize < 2e9)
    throw Error('请检查输出目录')
}
for (const k of ['TEMP', 'TMP', 'TMPDIR']) process.env[k] = dir
const full = process.argv.includes('release')
const sets = [
  ['竖屏封面', 1440, 2560],
  ['图文封面', 1440, 1920],
  ['横屏封面', 1920, 1080],
]
const { ctx, page: p } = await start(1080, 1920, '?shoot', '心中之城.html')
try {
  await p.waitForFunction(() => !!window.showCity)
  for (const [idx, [label, width, height]] of sets.entries()) {
    for (const m of full ? [+process.argv[3 + idx] || [1, 11, 2][idx]] : [1, 2, 11, 8]) {
      const shot = await p.evaluate(
        ({ w, h, id, full }) => {
          const wide = w > h,
            slim = w / h < 0.64,
            S = Math.min(w, h),
            T = Math.PI * 2
          const { s, single, blend } = window.showCity
          const back = document.querySelector('#stage')
          const cv = () => {
            let q = document.createElement('canvas')
            q.width = w
            q.height = h
            return q
          }
          const page = cv(),
            city = cv(),
            ctx = page.getContext('2d'),
            z = city.getContext('2d', { willReadFrequently: true })
          s.resize(w, h, full ? 1.29 : 1.53)
          const evening = id === 8,
            wing = id === 11,
            loft = id === 2
          const atmosphere = blend(single(id), single(0), evening ? 0.074 : 0.27)
          const xm = wide ? 0.714 : 0.453
          s.draw(4.062, atmosphere, {
            noCity: true,
            near: 1,
            turn: 0.129,
            travel: 4.517,
            walk: 0.92,
            pitch: -0.072,
            look: wide ? 1.848 : 1.924,
            cx: xm,
            cy: wide ? 0.406 : slim ? 0.273 : 0.274,
            bust: wide ? 1.886 : slim ? 2.533 : 2.788,
            sunX: wide ? 0.708 : 0.497,
            sunY: wide ? 0.475 : slim ? 0.58 : 0.575,
            sun: wide ? 1.56 : slim ? 0.807 : 0.884,
          })
          ctx.drawImage(back, 0, 0, w, h)
          function wash(x, y, X, Y, colors) {
            const m = ctx.createLinearGradient(w * x, h * y, w * X, h * Y)
            for (const [t, col] of colors) m.addColorStop(t, col)
            ctx.fillStyle = m
            ctx.fillRect(0, 0, w, h)
          }
          const dusk = [
            [0, '#08172a00'],
            [0.362, '#07192ec4'],
            [0.789, '#091b30f9'],
            [1, '#091728'],
          ]
          if (wide) wash(0.68, 0, 0.061, 0, dusk)
          else
            wash(0, 0.329, 0, 0.724, [
              [0, '#08172a00'],
              [0.438, '#0c192dc6'],
              [0.768, '#091a30fa'],
              [1, '#091728'],
            ])
          const frame = {
            noCharacter: true,
            cx: wide ? 0.31 : 0.5,
            cy: wide ? 0.384 : slim ? 0.548 : 0.535,
            el: evening ? 0.594 : loft ? 0.257 : 0.361,
            aim: [0, wing ? 4.66 : loft ? 3.53 : evening ? 1.742 : 0.668, 0],
            az: wing ? -0.051 : loft ? -0.112 : 0.173,
            span:
              (wing ? 53 : evening ? 44 : loft ? 35.7 : 39.43) /
              (wide ? 0.831 : ((slim ? 0.945 : 0.898) * w) / h),
            sharp: 0.15,
          }
          const t = loft ? 2.18 : wing ? 1.164 : evening ? 5.493 : 1.791
          function layer(matte) {
            s.draw(t, single(id), { ...frame, matte })
            z.drawImage(back, 0, 0, w, h)
            return z.getImageData(0, 0, w, h)
          }
          const color = layer(false),
            mask = layer(true)
          for (let j = 0; j < color.data.length; j += 4) color.data[j + 3] = mask.data[j]
          z.putImageData(color, 0, 0)
          ctx.save()
          ctx.shadowColor = '#050c1bc2'
          ctx.shadowOffsetY = S * 0.0143
          ctx.shadowBlur = S * 0.021
          ctx.drawImage(city, 0, 0)
          ctx.restore()
          if (!wide)
            wash(0, 0.652, 0, 0.976, [
              [0, '#04132300'],
              [0.791, '#041123ac'],
              [1, '#051226f5'],
            ])
          const x = w * (wide ? 0.307 : 0.5),
            Y = h * (wide ? 0.772 : slim ? 0.785 : 0.812),
            gold = '#efbe75'
          function star(x, y, r) {
            ctx.beginPath()
            for (let k = 0; k < 8; k++) {
              const angle = (T * k) / 8,
                l = k % 2 ? 0.253 * r : r
              ctx.lineTo(x + l * Math.cos(angle), y + l * Math.sin(angle))
            }
            ctx.fill()
          }
          const e = 0.028 * S
          ctx.strokeStyle = '#ffcc7ac4'
          ctx.lineWidth = 0.00132 * S
          ctx.strokeRect(e, e, w - 2 * e, h - 2 * e)
          ctx.lineWidth = S * 0.00082
          ctx.strokeStyle = '#ffce7991'
          ctx.strokeRect(e + S * 0.005, e + S * 0.005, w - 2 * e - 0.01 * S, h - 2 * e - 0.01 * S)
          ctx.fillStyle = gold
          for (const a of [e, w - e]) for (const b of [e, h - e]) star(a, b, 0.015 * S)
          function letters(text, x, y, size, gap, color, font = '"STZhongsong",SimSun,serif', weight = 600) {
            ctx.font = weight + ' ' + size * S + 'px ' + font
            ctx.fillStyle = color
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            const parts = Array.from(text)
            const widths = parts.map((c) => ctx.measureText(c).width)
            let current = x - 0.5 * (widths.reduce((a, b) => a + b, 0) + S * gap * (parts.length - 1))
            parts.forEach((letter, j) => {
              ctx.fillText(letter, current + widths[j] * 0.5, y)
              current += widths[j] + S * gap
            })
          }
          ctx.save()
          ctx.translate(x, Y)
          const size = wide ? 0.14 : slim ? 0.163 : 0.14
          ctx.shadowColor = '#020818'
          ctx.shadowBlur = S * 0.019
          ctx.shadowOffsetY = S * 0.006
          const gild = ctx.createLinearGradient(0, -size * S * 0.55, 0, size * S * 0.55)
          gild.addColorStop(0, '#e9af5d')
          gild.addColorStop(0.35, '#fff5d9')
          gild.addColorStop(0.67, '#ffeab7')
          gild.addColorStop(1, '#de8c37')
          letters('心中之城', 0, 0, size, 0.016, gild)
          const Y1 = -S * size * 0.735,
            Y2 = S * size * 0.831
          letters('ÉLISE   ✦   1786', 0, Y1, wide ? 0.0231 : 0.024, 0.0074, gold, 'Georgia', 400)
          for (const a of [-1, 1]) {
            const rule = ctx.createLinearGradient(S * 0.161 * a, 0, S * 0.36 * a, 0)
            rule.addColorStop(0, '#ffc370d6')
            rule.addColorStop(1, '#ffc37000')
            ctx.fillStyle = rule
            ctx.fillRect(S * 0.174 * a, Y1 - 0.001 * S, S * 0.181 * a, 0.00151 * S)
            ctx.fillStyle = gold
            star(S * 0.161 * a, Y1, 0.00956 * S)
          }
          letters('艾莉丝的十二道心声', 0, Y2, wide ? 0.0348 : slim ? 0.043 : 0.038, 0.0113, '#fff0c9')
          ctx.restore()
          if (!wide) {
            for (let i = 0; i < 3; i++) {
              ctx.fillStyle = gold
              star(x + (i - 1) * S * 0.041, h * 0.933, (i === 1 ? 0.012 : 0.006) * S)
            }
          }
          return page.toDataURL('image/jpeg', full ? 0.982 : 0.958).split(',')[1]
        },
        { w: full ? width : width / 4, h: full ? height : height / 4, id: m, full },
      )
      const file = full
        ? path.join(dest, '心中之城·' + label + '.jpg')
        : path.join(dir, 'try-' + idx + '-' + m + '.jpg')
      fs.writeFileSync(file, Buffer.from(shot, 'base64'))
      assert(inProject(fs.realpathSync(file)) && fs.statSync(file).size > 15000)
      console.log(file, m, fs.statSync(file).size)
    }
  }
} finally {
  await ctx.close()
}
