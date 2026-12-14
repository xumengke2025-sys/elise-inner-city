import { inProject, ffmpeg } from './fold-paths.mjs'
import fs from 'node:fs'
import { execFileSync, spawnSync } from 'node:child_process'
import path from 'node:path'
const dir = path.resolve('_render-temp/fold')
if (!inProject(fs.realpathSync(dir)) || fs.statfsSync(dir).bsize * fs.statfsSync(dir).bavail < 2e9)
  throw Error('请检查输出目录')
for (const k of ['TEMP', 'TMP', 'TMPDIR']) process.env[k] = dir
const ff = ffmpeg
const [name = '心声'] = process.argv.slice(2)
const dry = path.join(dir, name + '.wav')
const dest = path.join(dir, name + '-master.wav')
const opts = { windowsHide: true, encoding: 'utf8' }
const pass = ['-hide_banner', '-nostdin', '-y', '-i', dry, '-af']
const target = name === '心声' ? -14.5 : -16
const filter = 'highpass=f=27,highshelf=f=5290:g=-.69,lowShelf=f=161:g=1.05,'.replace('lowShelf', 'lowshelf')
const r = spawnSync(
  ff,
  [...pass, filter + 'loudnorm=I=' + target + ':LRA=11:TP=-1.6:print_format=json', '-f', 'null', '-'],
  opts,
)
fs.writeFileSync(path.join(dir, name + '-测量.log'), r.stderr)
if (r.status) throw Error(r.stderr.slice(-932))
const stats = JSON.parse(r.stderr.match(/{\s*"input_i"[^}]+}/)[0])
const gain = Math.min(target - Number(stats.input_i), -1.5 - Number(stats.input_tp) + 1.51)
const chain =
  filter +
  'volume=' +
  gain +
  'dB,aresample=192000,alimiter=level_in=1:level_out=1:limit=0.829:attack=5:release=85:level=false:latency=true,aresample=48000'
execFileSync(ff, [...pass, chain, '-c:a', 'pcm_s24le', '-ar', '48000', dest], opts)
console.log(stats, gain, dest)
