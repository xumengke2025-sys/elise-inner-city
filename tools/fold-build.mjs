import { inProject } from './fold-paths.mjs'
import { build } from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
const root = process.cwd()
if (!inProject(root) || fs.statfsSync(root).bavail * fs.statfsSync(root).bsize < 256e6)
  throw Error('请检查项目路径与剩余空间')
const tmp = path.join(root, '_render-temp', 'fold')
fs.mkdirSync(tmp, { recursive: true })
for (const key of ['TEMP', 'TMP', 'TMPDIR']) process.env[key] = tmp
const read = (f) => fs.readFileSync(f, 'utf8')
const { outputFiles, metafile } = await build({
  entryPoints: ['src/fold/main.js'],
  bundle: true,
  format: 'iife',
  target: 'es2020',
  minify: true,
  write: false,
  metafile: true,
  legalComments: 'inline',
})
const files = Object.keys(metafile.inputs).filter((f) => f.startsWith('src/'))
const img = (f, ext) =>
  'data:image/' + ext + ';base64,' + fs.readFileSync('src/midnight/' + f).toString('base64')
const game = outputFiles[0].text
  .replace('MODEL_TEXTURE', () => img('model.jpg', 'jpeg'))
  .replace('TAILOR_TEXTURE', () => img('elise.png', 'png'))
  .replace('SOUND_PALETTE', () => fs.readFileSync('src/fold/palette.mp3').toString('base64'))
  .replaceAll('</script>', '<\\/script>')
const html =
  read('src/fold/page.html')
    .replace('/*CSS*/', () => read('src/fold/screen.css'))
    .replace('/*GAME*/', () => game) +
  '\n<!--\n' +
  read(new URL('../LICENSE', import.meta.resolve('three'))) +
  `\nMotion derived from KayKit Adventurers 1.0, Kay Lousberg (CC0 1.0).\nInstrument samples from VS Chamber Orchestra: Community Edition, Sam Gossner & Simon Dalzell, sample editing Elan Hickler/Soundemote (CC0 1.0).\nhttps://creativecommons.org/publicdomain/zero/1.0/` +
  '\n-->\n'
if (
  html.includes('SOUND_PALETTE') ||
  !html.includes('data:image/jpeg;base64,') ||
  !html.includes('data:image/png;base64,')
)
  throw Error('未嵌入造型原稿')
fs.mkdirSync('dist', { recursive: true })
fs.writeFileSync('dist/心中之城.html', html)
if (process.argv.includes('--release')) fs.writeFileSync('dist/index.html', html)
fs.writeFileSync(path.join(tmp, 'sources.json'), JSON.stringify(files, null, 2))
await import('./fold-prompts.mjs')
console.log('心中之城', Buffer.byteLength(html), 'bytes', files.length, 'modules')
