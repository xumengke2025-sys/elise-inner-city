import { moods } from './feelings.js'
import { TAU } from '../atelier.js'

const logo = `<svg viewBox="-43 -43 86 86" fill="none" stroke="currentColor" stroke-linejoin="round">
<circle r="35.5" stroke-width=".85"/><circle r="31" stroke-width="1.5" stroke-dasharray="1 3.058"/><circle r="26.5" fill="#101e2b" fill-opacity=".54"/>
<path d="M0-42l3 12-3 6-3-6ZM0 42l-3-12 3-6 3 6ZM-42 0l10 3 6-3-6-3ZM42 0l-10-3-6 3 6 3Z" fill="currentColor"/>
<g fill="#ffd48a" stroke-width=".52"><path d="M-29-16L-4-4-10 12ZM29-16L4-4 10 12Z"/><path d="M-24 1L-8 7-6 20ZM24 1L8 7 6 20Z"/></g>
<path d="M0-25L8-1 0 26-8-1Z" fill="#bc4736"/><path d="M0-25V26L-8-1Z" fill="#ffebaf"/><circle r="5" fill="#192939"/><path d="M-2 0L0-3 2 0 0 3Z" fill="#ffd88e"/>
</svg>`
const glyphs = [
  // breath and tide
  'M4 20q6-4 12 0t12 0M7 25q5-3 9 0t9 0M5 15h22M9 15a7 7 0 0 1 14 0M16 2v3M5 6l3 3m19-3-3 3',
  // folded blossom
  'M16 27C7 26 5 20 3 11c9 1 11 5 13 14M16 27c9-1 11-7 13-16-9 1-11 5-13 14M11 13Q11 9 16 3q5 6 5 10M16 10v15M7 26l9 1 9-1',
  // balloon
  'M13 26h6v3h-6zM11 20q-5-4-5-9a10 9 0 0 1 20 0q0 5-5 9l-2 3h-6ZM16 2q-9 8-1 21M16 2q9 8 1 21M7 15h18M13 23v3m6-3v3',
  // joining
  'M16 27C12 23 3 17 3 11c0-8 10-9 13-2 3-7 13-6 13 2 0 6-9 12-13 16ZM6 12l10 6 10-6M16 9v17',
  // clock
  'M16 5a11 11 0 1 0 .01 0M16 2v5M7 4l-4 4M25 4l4 4M16 10v7l6-4M7 25l-2 3m20-3 2 3M16 23v1M8 16h1m14 0h1',
  // retreat
  'M7 22q-5-6-4-14 8 4 10 17M25 22q5-6 4-14-8 4-10 17M16 3l-5 9 5 16 5-16ZM16 11v11M8 26l8 3 8-3',
  // rift
  'M5 23L3 7l8 8 4-13 5 13 9-8-4 16-10 6ZM15 3l-2 16 4-2-2 12M5 13l6 10m16-10-6 10',
  // raindrop
  'M16 2C13 8 8 12 8 17a8 8 0 0 0 16 0c0-5-5-9-8-15ZM12 16q-1 4 3 5M6 21q-3 1-3 3c0 6 26 6 26 0q0-2-3-3',
  // distant moon
  'M23 23A12 12 0 1 1 14 4a10 10 0 0 0 9 19ZM23 3l1.4 6L29 11l-4.6 1.3L23 18l-1.4-5.7L17 11l4.6-2Z',
  // open letter
  'M3 8l13 9 13-9M3 8l13-6 13 6v17H3ZM3 25l9-10m17 10-9-10M16 8v5m-2-2h4',
  // crane
  'M2 8l12 7L25 3l-3 13 8 4-10 1-4 7-3-9-8-2ZM14 15l2 13M14 15l8 1-6 12M22 16l3-5 4 1',
  // dawn
  'M16 2l3.5 10L30 16l-10.5 4L16 30l-3.5-10L2 16l10.5-4ZM16 6v20M6 16h20M5 5l4 4m18-4-4 4M5 27l4-4m18 4-4-4',
]
const icons = {
  mute: 'M5 13v6h5l6 5V8l-6 5ZM21 13l6 6m0-6-6 6',
  sound: 'M5 13v6h5l6 5V8l-6 5ZM21 12q4 4 0 8m3-12q9 8 0 16',
  pause: 'M12 9v14M20 9v14',
  play: 'M11 7l13 9-13 9Z',
  focus: 'M4 12V5h7M21 5h7v7M4 20v7h7m10 0h7v-7M16 10a4 4 0 1 0 .01 0M9 24q2-6 7-6t7 6',
  city: 'M3 26h26M5 25V14l4-5 4 5v11M13 25V9l4-6 4 6v16M21 25V15l3-4 3 4v10M17 13v3M9 17v2',
  home: 'M16 6a10 10 0 1 0 .01 0M16 2v7m0 14v7M2 16h7m14 0h7M14 16l2-3 2 3-2 3Z',
  hide: 'M2 16Q16-3 30 16 16 35 2 16ZM16 11a5 5 0 1 0 .01 0',
  show: 'M5 5l22 22M12 8q10-3 18 8l-5 6M7 10l-5 6q7 10 18 8M12 13a5 5 0 0 0 7 7',
  prev: 'M24 16H6m8-8-8 8 8 8',
  next: 'M8 16h18m-8-8 8 8-8 8',
  auto: 'M26 11A11 11 0 0 0 5 17M6 21a11 11 0 0 0 21-6M20 11h6V5M12 21H6v6M14 12l6 4-6 4Z',
}
const svg = (d) =>
  '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  d +
  '"/></svg>'
const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']
const $ = (q) => document.querySelector(q)
export function interfaceFor(handle) {
  $('#mark').innerHTML = logo
  const buttons = ['music', 'auto', 'pause', 'focus', 'home', 'hide']
  $('#tools').innerHTML = buttons.map((key) => '<button data-a="' + key + '"></button>').join('')
  $('#moods').innerHTML = moods
    .map(
      ({ i, name }) =>
        '<button data-index="' +
        i +
        '" aria-label="' +
        name +
        '"><i>' +
        svg(glyphs[i]) +
        '</i><span>' +
        name +
        '</span></button>',
    )
    .join('')
  const nav = Array.from($('#moods').children)
  for (const d of ['prev', 'next']) $('[data-a=' + d + ']').innerHTML = svg(icons[d])
  function button(key, icon, label, pressed) {
    const el = $('[data-a=' + key + ']')
    if (el.title !== label) {
      el.title = label
      el.setAttribute('aria-label', label)
      el.innerHTML = svg(icons[icon])
    }
    if (pressed != null) el.setAttribute('aria-pressed', String(pressed))
  }
  let last = -1,
    prev = -1
  const section = $('main section'),
    input = $('#strength')
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button')
    if (!b || b.disabled) return
    handle(b.dataset.a ?? +b.dataset.index)
  })
  input.oninput = (e) => handle('strength', +input.value)
  function display({ index, level, music, near, auto, paused, clean }) {
    if (index !== last) {
      const m = moods[index]
      $('h2').textContent = m.name
      $('#line').textContent = m.line
      $('#counter em').textContent = roman[index]
      nav.forEach((el, i) => el.setAttribute('aria-pressed', String(i === index)))
      if (last !== -1 && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
        section.getAnimations().forEach((a) => a.cancel())
        section.animate(
          [
            { opacity: 0.12, transform: 'translateY(8px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 670, easing: 'cubic-bezier(.18,.78,.17,1)' },
        )
      }
      last = index
    }
    if (prev !== level) {
      $('#scale').style.setProperty('--progress', level + '%')
      $('output').textContent = level + '%'
      input.value = level
      input.setAttribute('aria-valuetext', level + '%')
      prev = level
    }
    document.body.classList.toggle('bare', clean)
    button('music', music ? 'sound' : 'mute', music ? '关闭音乐' : '开启音乐', music)
    button('focus', near ? 'city' : 'focus', near ? '看整座城' : '跟随艾莉丝', near)
    button('auto', 'auto', auto ? '停止轮播' : '自动轮换心声', auto)
    button('pause', paused ? 'play' : 'pause', paused ? '继续' : '暂停', paused)
    button('hide', clean ? 'show' : 'hide', clean ? '显示界面' : '隐藏界面', clean)
    button('home', 'home', '重置镜头')
  }
  return { display }
}
