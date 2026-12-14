import { inProject, ffmpeg, ffprobe } from './fold-paths.mjs'
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
const root = process.cwd()
if (!inProject(root)) throw Error('导出请使用项目目录')
const dir = path.join(root, '_render-temp', 'fold')
const release = path.join(root, '成片', '心中之城·心声')
fs.mkdirSync(release, { recursive: true })
for (const base of [dir, release]) {
  if (!inProject(fs.realpathSync(base)) || fs.statfsSync(base).bavail * fs.statfsSync(base).bsize < 2e9)
    throw Error('请检查输出目录')
}
for (const k of ['TMP', 'TEMP', 'TMPDIR']) process.env[k] = dir
const ff = ffmpeg
const fp = ffprobe
const flags = { windowsHide: true, encoding: 'utf8', maxBuffer: 32e6 }
function run(log, args) {
  const out = fs.openSync(path.join(dir, log + '.log'), 'w')
  try {
    execFileSync(ff, ['-y', '-nostdin', '-hide_banner', ...args], { ...flags, stdio: ['ignore', out, out] })
  } finally {
    fs.closeSync(out)
  }
}
function probe(file) {
  const cmd = [
    '-v',
    'error',
    '-show_entries',
    'stream=index,codec_name,width,height,duration,avg_frame_rate,nb_frames,sample_rate,channels,pix_fmt,color_space:format=size,duration',
    '-of',
    'json',
    file,
  ]
  return JSON.parse(execFileSync(fp, cmd, flags))
}
const versions = {
  social: ['心中之城·艾莉丝_竖屏发布版', 1080, 1920, 1800, '心声'],
  v: ['心中之城·艾莉丝_竖屏宣传片', 1080, 1920, 1800, '心声'],
  h: ['心中之城·艾莉丝_横屏宣传片', 1920, 1080, 1800, '心声'],
  live: ['心中之城·实机操作', 1440, 850, 1080, '漫步'],
}
const [mode = 'all', ...ids] = process.argv.slice(2)
for (const id of ids.length ? ids : ['v', 'h']) {
  const [title, w, h, frames, score] = versions[id]
  const small = id === 'social'
  const folder = path.join(dir, 'print-' + (small ? 'v' : id))
  const track = path.join(dir, 'negative-' + id + '.mp4')
  let audio = path.join(dir, score + '-master.wav')
  if (score === '心声' && !fs.existsSync(audio)) audio = path.join(root, '配乐', '十二响以后.wav')
  const output = path.join(release, title + '.mp4')
  const pf = (n) => path.join(folder, 'f' + String(n).padStart(4, '0') + '.jpg')
  if (mode === 'encode' || mode === 'all') {
    for (let i = 0; i < frames; i++) if (fs.statSync(pf(i)).size < 2500) throw Error('invalid frame ' + i)
    const picture = probe(pf(0)).streams[0]
    if (picture.width !== w || picture.height !== h || !inProject(fs.realpathSync(pf(0))))
      throw Error('首帧不匹配')
    console.log(id, 'verified frames', frames, w, h)
    run('encode-' + id, [
      '-framerate',
      '30',
      '-start_number',
      '0',
      '-i',
      path.join(folder, 'f%04d.jpg'),
      '-frames:v',
      String(frames),
      '-an',
      '-vf',
      'scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p',
      '-color_range',
      'tv',
      '-colorspace',
      'bt709',
      '-color_primaries',
      'bt709',
      '-color_trc',
      'bt709',
      '-c:v',
      'libx264',
      '-profile:v',
      'high',
      '-level:v',
      '4.1',
      '-preset',
      'slow',
      '-threads',
      '10',
      '-crf',
      small ? '19' : '16',
      '-maxrate',
      small ? '10300k' : '28M',
      '-bufsize',
      small ? '16000k' : '55M',
      '-g',
      '60',
      '-keyint_min',
      '12',
      '-movflags',
      '+faststart',
      track,
    ])
    console.log(id, 'encoded', probe(track))
  }
  if (mode === 'mux' || mode === 'all') {
    run('mux-' + id, [
      '-i',
      track,
      '-i',
      audio,
      '-map',
      '0:v',
      '-map',
      '1:a',
      '-c:v',
      'copy',
      '-c:a',
      'aac',
      '-b:a',
      '256k',
      '-ar',
      '48000',
      '-ac',
      '2',
      '-metadata',
      'title=' + title,
      '-t',
      String(frames / 30),
      '-movflags',
      '+faststart',
      output,
    ])
  }
  if (mode !== 'encode') {
    const info = probe(output)
    const [v, a] = info.streams
    if (
      v.codec_name !== 'h264' ||
      v.width !== w ||
      v.height !== h ||
      +v.nb_frames !== frames ||
      v.avg_frame_rate !== '30/1' ||
      v.pix_fmt !== 'yuv420p' ||
      v.color_space !== 'bt709' ||
      a.codec_name !== 'aac' ||
      a.channels !== 2 ||
      a.sample_rate !== '48000' ||
      Math.abs(+a.duration - frames / 30) > 0.03 ||
      Math.abs(+v.duration - frames / 30) > 0.01
    )
      throw Error('成片规格不一致')
    run('decode-' + id, [
      '-v',
      'error',
      '-xerror',
      '-i',
      output,
      '-map',
      '0:v',
      '-map',
      '0:a',
      '-f',
      'null',
      '-',
    ])
    run('loudness-' + id, ['-i', output, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-'])
    const levels = fs
      .readFileSync(path.join(dir, 'loudness-' + id + '.log'), 'utf8')
      .split('Summary:')
      .at(-1)
    fs.writeFileSync(
      path.join(dir, 'delivery-' + id + '.json'),
      JSON.stringify({ ...info, title, levels, decode: 'passed' }, null, 2),
    )
    console.log(output, info, levels.slice(-360))
  }
}
