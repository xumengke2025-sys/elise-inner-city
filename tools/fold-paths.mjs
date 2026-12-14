// Keep temporary work in the current checkout. On the Windows production
// workstation every write must stay on D:, including after resolving links.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const isWindows = process.platform === 'win32'
const allowedDrive = (p) => !isWindows || /^D:[\\/]/i.test(p)
const root = fs.realpathSync(fileURLToPath(new URL('../', import.meta.url)))
if (!allowedDrive(root) || fs.realpathSync(process.cwd()) !== root)
  throw Error('请在项目根目录运行工具，Windows 制作环境请使用 D 盘')

export function inProject(p) {
  const to = path.resolve(p)
  const rel = path.relative(root, to)
  return allowedDrive(to) && !path.isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + path.sep)
}

const work = path.join(root, '_render-temp', 'fold')
for (const dir of [path.dirname(work), work]) {
  fs.mkdirSync(dir, { recursive: true })
  if (!inProject(fs.realpathSync(dir))) throw Error('临时目录位于项目之外')
}
for (const name of ['TEMP', 'TMP', 'TMPDIR']) process.env[name] = work
export const ffmpeg = process.env.FFMPEG || 'ffmpeg'
export const ffprobe =
  process.env.FFPROBE ||
  (path.isAbsolute(ffmpeg)
    ? path.join(path.dirname(ffmpeg), isWindows ? 'ffprobe.exe' : 'ffprobe')
    : 'ffprobe')
