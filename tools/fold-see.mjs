import { inProject } from './fold-paths.mjs'
import { out, start } from './browser.mjs'
import fs from 'node:fs'
import path from 'node:path'
const dir = path.join(out, 'fold')
fs.mkdirSync(dir, { recursive: true })
if (!inProject(fs.realpathSync(dir)) || fs.statfsSync(dir).bavail * fs.statfsSync(dir).bsize < 512e6)
  throw Error('请检查项目目录')
const [list = '0', width = '1280', height = '800', view = '{}', t = '1', key = 'look', strength = '1'] =
  process.argv.slice(2)
const { page: p, ctx } = await start(+width, +height, '?shoot', '心中之城.html')
try {
  await p.waitForFunction(() => !!window.showCity, null, { timeout: 12000 })
  for (const str of list.split(',')) {
    const [i, time, weight] = str.split(':')
    const file = path.join(dir, key + '-' + str.replaceAll(':', '_') + '.jpg')
    const { frame, stats } = await p.evaluate(
      ([i, V, t, amount]) => {
        const { s, single } = window.showCity
        s.draw(t, single(i, amount), V)
        const { sectors, ...stats } = s.inspect()
        return { frame: document.querySelector('#stage').toDataURL('image/jpeg', 0.952).split(',')[1], stats }
      },
      [+i, JSON.parse(view), +(time ?? t), +(weight ?? strength)],
    )
    fs.writeFileSync(file, Buffer.from(frame, 'base64'))
    if (!inProject(fs.realpathSync(file)) || fs.statSync(file).size < 9000)
      throw Error('首帧异常 ' + file)
    console.log(file, fs.statSync(file).size, stats.figures, stats.triangles, stats.draws)
  }
} finally {
  await ctx.close()
}
