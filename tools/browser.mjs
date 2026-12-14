import { inProject } from './fold-paths.mjs'
import { chromium } from 'playwright-core'
import path from 'node:path'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
export const out = path.resolve('_render-temp')
export async function start(width = 1440, height = 900, args = '', file = 'index.html') {
  if (!inProject(out)) throw Error('Use the project folder')
  fs.mkdirSync(out, { recursive: true })
  if (
    !inProject(fs.realpathSync(out)) ||
    fs.statfsSync(out).bavail * fs.statfsSync(out).bsize < 512e6
  )
    throw Error('工作目录空间不足')
  for (const key of ['TEMP', 'TMP', 'TMPDIR']) process.env[key] = out
  let id = process.pid
  let ctx = await chromium.launchPersistentContext(path.join(out, 'edge-' + id), {
    executablePath: process.env.BROWSER_PATH ||
      (process.platform === 'win32' ? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' : undefined),
    headless: true,
    viewport: { width, height },
    args: [
      '--no-first-run',
      '--disable-extensions',
      '--disable-background-networking',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--enable-gpu',
      ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []),
      '--enable-unsafe-swiftshader',
      '--force_high_performance_gpu',
      '--disk-cache-dir=' + path.join(out, 'cache' + id),
    ],
    ignoreDefaultArgs: ['--disable-gpu'],
  })
  const page = ctx.pages()[0]
  await page.route(/^https?:/, (route) => {
    console.error('Blocked remote resource', route.request().url())
    return route.abort()
  })
  page.on('console', (m) => {
    if (m.type() !== 'info') console.log(m.text().slice(0, 1800))
  })
  page.on('pageerror', (m) => console.log(m.stack))
  await page.goto(pathToFileURL(path.resolve('dist', file)).href + args)
  console.log(
    await page.evaluate(() => {
      const gl = document.querySelector('canvas')?.getContext('webgl2')
      return gl?.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL)
    }),
  )
  return { ctx, page }
}
export async function still(page, name) {
  let buffer = await page.evaluate(
    () => document.querySelector('canvas').toDataURL('image/jpeg', 0.94).split(',')[1],
  )
  let p = path.join(out, name + '.jpg')
  fs.writeFileSync(p, Buffer.from(buffer, 'base64'))
  console.log(p, fs.statSync(p).size)
}
