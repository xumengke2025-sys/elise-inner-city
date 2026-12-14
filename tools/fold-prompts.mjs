import fs from 'node:fs'
import { inProject } from './fold-paths.mjs'

// The downloadable prompt page has no remote dependencies.
const read = (name) => fs.readFileSync('prompts/' + name,'utf8').trim()
const list = ['from-scratch.txt','remix.txt','quick.txt'].map(read)
const template = read('template.html')
const html = template.replace('/*TEXTS*/[]', () => JSON.stringify(list).replaceAll('<','\\u003c')) + '\n'
if (!list.every(Boolean) || html.includes('/*TEXTS*/') || !html.includes(list[2])) throw Error('提示词缺失')
if (!inProject(fs.realpathSync('dist'))) throw Error('输出位置无效')
fs.writeFileSync('dist/prompt.html',html)
console.log('Built dist/prompt.html ·', list.map(s=>s.length).join(' / '))
