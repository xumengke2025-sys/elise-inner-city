import { inProject } from './fold-paths.mjs'
import path from 'node:path'
import fs from 'node:fs'
import { promisify } from 'node:util'
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
const exec = promisify(execFile)
const folder = path.resolve('_render-temp/fold')
if (!inProject(folder)) throw Error('请在项目目录运行')
fs.mkdirSync(folder, { recursive: true })
if (
  !inProject(fs.realpathSync(folder)) ||
  fs.statfsSync(folder).bsize * fs.statfsSync(folder).bavail < 1e9
)
  throw Error('工作目录空间不足')
for (const k of ['TMP', 'TEMP', 'TMPDIR']) process.env[k] = folder
const vs = path.join(folder, 'vsco')
fs.mkdirSync(vs, { recursive: true })
const commit = '440300901dfe9275fd84e0b7763af1f8443ae62e'
const fetchFile = async (url, file) =>
  exec(
    process.platform === 'win32' ? 'curl.exe' : 'curl',
    ['-LfsS', '--retry', '2', '--retry-all-errors', '--max-time', '75', '--output', file, url],
    { windowsHide: true },
  )
const file = path.join(folder, 'vsco.json')
if (!fs.existsSync(file))
  await fetchFile(
    'https://api.github.com/repos/sgossner/VSCO-2-CE/git/trees/' + commit + '?recursive=1',
    file,
  )
const tree = JSON.parse(fs.readFileSync(file))
if (tree.sha !== commit) throw Error('库版本变化')
const jobs = []
function choose(id, template, keys) {
  for (const key of keys.split(' ')) {
    const target = template.replace('*', key) + '.wav'
    const info = tree.tree.find((o) => o.path.toLowerCase() === target.toLowerCase())
    if (!info) throw Error(target)
    jobs.push({ ...info, id: id + '-' + key })
  }
}
choose('vc', 'Strings/Cello Section/susvib/susvib_*_v1_1', 'C1 E1 G1 B1 D2 F2 A2 C3 E3 G3')
choose('vi', 'Strings/Violin Section/susVib/VlnEns_susVib_*_v1', 'G2 B2 D3 F#3 A3 C4 E4 G4 B4')
choose('va', 'Strings/Viola Section/susvib/ViolaEns_susvib_*_v1_1', 'C2 G2 B2 D3 F3 A3 C4')
choose('pizz', 'Strings/Violin Section/Pizz/VlnEns_Pizz_*_v2_rr1', 'G2 D3 A3 C4 E4 G4')
choose('sp', 'Strings/Violin Section/Spic/VlnEns_Spic_*_v2_rr1', 'G2 D3 A3 E4')
choose('st', 'Strings/Cello Section/spic/spic_*_v2_RR1', 'C1 G1 D2 A2 C3')
choose('harp', 'Strings/Harp/KSHarp_*_mf', 'D2 A2 C3 E3 G3 B3 D4 F4 A4 C5 E5 G5 B5 D6')
choose('horn', 'Brass/F Horn/sus/MOHorn_sus_*_v2_1', 'G1 D2 A2 C3')
choose('flute', 'Woodwinds/Flute/susvib/LDFlute_susvib_*_v1_1', 'E3 A3 C4 E4 A4')
choose('solo', 'Strings/Solo Violin/Arco Vib/LLVln_ArcoVib_*_p', 'G3 C4 E4 A4 C5 E5 G5')
choose('bass', 'VSCO 1 Percussion/drums/bass/bdrum_*_1', 'ff mp muted_ff p')
choose('cym', 'VSCO 1 Percussion/varMetal/Cymbals/susp/susp_hit_softmall_*', 'mp roll2_cresc')
choose('bell', 'Percussion/Glock/glock_medium_*', 'G4 C5 G5 C6')
const valid = (fn, j) =>
  fs.existsSync(fn) &&
  fs.statSync(fn).size === j.size &&
  createHash('sha1')
    .update('blob ' + j.size + '\x00')
    .update(fs.readFileSync(fn))
    .digest('hex') === j.sha
fs.writeFileSync(path.join(vs, 'parts.json'), JSON.stringify(jobs, null, 2))
const queue = jobs.slice(),
  errors = []
async function worker() {
  while (queue.length) {
    const j = queue.shift()
    const filename = path.join(vs, j.id + '.wav')
    if (valid(filename, j)) continue
    try {
      await fetchFile(
        'https://raw.githubusercontent.com/sgossner/VSCO-2-CE/' +
          commit +
          '/' +
          j.path.split('/').map(encodeURIComponent).join('/'),
        filename,
      )
      if (!valid(filename, j)) throw Error('bad SHA')
      console.log(j.id, j.size)
    } catch (e) {
      console.error(j.id, String(e))
      errors.push(j.id)
    }
  }
}
await Promise.all(Array.from({ length: 5 }, worker))
if (errors.length) throw Error(errors.join(','))
console.log(jobs.length + ' CC0 samples verified')
