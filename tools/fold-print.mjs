// This function runs inside the same browser as the game. No captured stills
// are animated. Every shutter sample calls the world, rig and materials anew.
export function setup({ width, height, ratio, preview }) {
  const W = width,
    H = height,
    wide = W > H,
    M = Math.min(W, H)
  const { s } = window.showCity
  s.resize(W, H, ratio)
  const stage = document.querySelector('#stage')
  const paper = document.createElement('canvas')
  paper.width = W
  paper.height = H
  const c = paper.getContext('2d', { alpha: false, willReadFrequently: false })
  c.imageSmoothingEnabled = true
  c.imageSmoothingQuality = 'high'
  const edge = document.createElement('canvas')
  edge.width = W
  edge.height = H
  const b = edge.getContext('2d')
  const rad = b.createRadialGradient(
    W * 0.5,
    H * 0.482,
    M * 0.251,
    W * 0.5,
    H * 0.482,
    Math.max(W, H) * 0.643,
  )
  rad.addColorStop(0, 'rgba(7,13,22,0)')
  rad.addColorStop(0.78, 'rgba(9,16,29,.105)')
  rad.addColorStop(1, 'rgba(6,11,23,.441)')
  b.fillStyle = rad
  b.fillRect(0, 0, W, H)
  const u = (x) => Math.min(1, Math.max(x, 0))
  const S = (x) => u(x) ** 2 * (3 - 2 * u(x))
  const fade = (t, a, b) => S((t - a) / (b - a))
  const alive = (t, a, b, d = 0.344) => fade(t, a, a + d) * fade(t, b, b - d)
  const PI = Math.PI,
    A = PI * 2
  const gold = '#fbd796',
    ink = '#081427',
    milk = '#fff2cd'
  const CN = '"STZhongsong","Songti SC",SimSun,serif',
    EN = 'Georgia,"Times New Roman",serif'
  function words(str, x, y, size, gap, color = milk, font = CN, bold = 400) {
    c.fillStyle = color
    c.font = bold + ' ' + size + 'px ' + font
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    const letters = Array.from(str)
    const widths = letters.map((ch) => c.measureText(ch).width)
    let p = x - 0.5 * (widths.reduce((a, b) => a + b, 0) + (letters.length - 1) * gap)
    for (const [i, ch] of letters.entries()) {
      c.fillText(ch, p + widths[i] * 0.5, y)
      p += gap + widths[i]
    }
  }
  function shadow(strength = 1) {
    c.shadowBlur = M * 0.013 * strength
    c.shadowOffsetX = 0
    c.shadowOffsetY = M * 0.003
    c.shadowColor = '#071120dc'
  }
  function gem(x, y, r, color = gold) {
    c.fillStyle = color
    c.beginPath()
    c.moveTo(x, y - r)
    c.lineTo(x + 0.28 * r, y - 0.22 * r)
    c.lineTo(x + 0.81 * r, y)
    c.lineTo(x + 0.28 * r, y + 0.22 * r)
    c.lineTo(x, y + r)
    c.lineTo(x - 0.28 * r, y + 0.22 * r)
    c.lineTo(x - 0.81 * r, y)
    c.lineTo(x - 0.28 * r, y - 0.22 * r)
    c.closePath()
    c.fill()
  }
  function stencil(x, y, r, g = 1) {
    c.save()
    c.globalAlpha *= g
    c.strokeStyle = gold
    c.lineWidth = M * 0.0014
    c.beginPath()
    c.arc(x, y, r, 0, A)
    c.stroke()
    c.restore()
  }
  function shade(x, y, X, Y, opacity = 1) {
    const h = c.globalAlpha
    c.globalAlpha *= opacity
    const wash = c.createLinearGradient(x, y, X, Y)
    wash.addColorStop(0, 'rgba(4,13,26,0)')
    wash.addColorStop(0.5, 'rgba(6,17,33,.55)')
    wash.addColorStop(1, '#050e1c')
    c.fillStyle = wash
    c.fillRect(0, 0, W, H)
    c.globalAlpha = h
  }
  function rule(x, y, l, h = 1) {
    c.save()
    const extent = 0.136 * M * l
    c.fillStyle = gold
    for (const side of [-1, 1]) {
      const line = c.createLinearGradient(x, y, x + side * extent, y)
      line.addColorStop(0, '#f8c270fa')
      line.addColorStop(1, '#f9cf8521')
      c.fillStyle = line
      c.fillRect(x + side * 0.024 * M, y, side * (extent - 0.024 * M), M * 0.00161)
    }
    gem(x, y, 0.0141 * M * h)
    c.restore()
  }
  const lines = [
    [0.155, 3.61, '我心里有一座城。'],
    [6.56, 10.29, '一欢喜，满城花开。'],
    [20.361, 22.745, '一害怕，就躲起来。'],
    [31.958, 35.936, '还有人听得见吗？'],
    [40.924, 44.274, '让它飞吧。'],
    [49.891, 54.363, '明天，我想再试一次。'],
  ]
  function caption(t) {
    for (const [a, z, text] of lines) {
      const f = alive(t, a, z, 0.337)
      if (!f) continue
      const g = fade(t, a, a + 0.741),
        at = wide ? 0.854 : 0.754
      const size = wide ? 0.0477 : 0.0543
      c.save()
      shade(0, H * (at - 0.213), 0, H * (at + 0.177), f * 0.907)
      c.globalAlpha = f
      c.translate(0, M * 0.017 * (1 - g))
      shadow(0.79)
      if (!wide) rule(W * 0.5, H * (at - 0.041), 0.53 + 0.47 * g, 0.81)
      if (wide) {
        gem(W * 0.5 - (text.length + 0.53) * M * size * 0.556, H * at, 0.0123 * M)
        gem(W * 0.5 + (text.length + 0.53) * M * size * 0.556, H * at, 0.0123 * M)
      }
      words(text, W * 0.5 + M * size * 0.24, H * at, M * size, M * (0.005 + 0.0023 * (1 - g)), milk, CN, 600)
      c.restore()
    }
  }
  function title(t, cover = false) {
    const f = cover ? 1 : fade(t, 54.84, 55.81)
    if (f <= 0) return
    const g = cover ? 1 : fade(t, 54.97, 56.32),
      h = cover ? 1 : fade(t, 55.51, 56.85)
    const X = W * (wide ? 0.293 : 0.5),
      Y = H * (wide ? 0.49 : cover ? 0.723 : 0.704)
    c.save()
    if (wide) shade(W * 0.702, 0, W * 0.043, 0, f * 0.943)
    else shade(0, H * (cover ? 0.496 : 0.48), 0, H * 0.897, f * 0.973)
    c.translate(X, Y + 0.04 * M * (1 - g))
    c.globalAlpha = f
    c.save()
    const sz = M * (wide ? 0.321 : 0.294)
    c.globalAlpha *= 0.409
    c.rotate(0.124 * (t - 55))
    stencil(0, 0, sz, 0.667)
    stencil(0, 0, sz * 0.94, 0.96)
    for (let j = 0; j < 120; j++) {
      c.rotate(A / 120)
      c.fillStyle = j % 5 ? '#f5c47fbb' : gold
      const y = (0.881 - (j % 5 ? 0.022 : 0.094)) * sz
      c.fillRect(-M * (j % 5 ? 0.00068 : 0.00119), y, M * (j % 5 ? 0.00136 : 0.00238), sz * 0.92 - y)
      if (!(j % 15)) gem(0, sz, sz * 0.065)
    }
    c.restore()
    shadow()
    const size = M * (wide ? 0.132 : cover ? 0.161 : 0.151)
    const fill = c.createLinearGradient(0, -size * 0.5, 0, size * 0.5)
    fill.addColorStop(0, '#ffdb8e')
    fill.addColorStop(0.32, '#fff4cd')
    fill.addColorStop(0.75, '#ffdfa1')
    fill.addColorStop(1, '#e8a44f')
    words('心中之城', 0, 0, size, M * (0.016 + 0.028 * (1 - g)), fill, CN, 700)
    c.globalAlpha = h
    rule(0, M * 0.117, 0.95, 0.931)
    words('艾莉丝的十二道心声', 0, M * 0.177, M * (cover ? 0.041 : 0.035), M * 0.009, milk, CN)
    words('ÉLISE   ✦   1786', 0, -M * 0.126, M * 0.026, M * 0.006, gold, EN)
    c.restore()
  }
  function transition(t) {
    // A short optical bloom on the clock match, paper catching light.
    for (const [at, span, X, Y, rgb, amp] of [
      [2.517, 0.14, 0.5, 0.479, '255,224,149', 0.33],
      [6.187, 0.23, 0.36, 0.66, '255,191,102', 0.291],
      [10.651, 0.194, 0.86, 0.44, '255,217,164', 0.219],
      [15.417, 0.242, 0.362, 0.325, '252,141,85', 0.268],
      [23.66, 0.161, 0.5, 0.6, '251,81,31', 0.315],
      [36.17, 0.327, 0.23, 0.49, '248,197,119', 0.275],
      [42.863, 0.296, 0.76, 0.427, '255,225,151', 0.353],
      [49.287, 0.329, 0.512, 0.41, '255,233,191', 0.365],
      [54.787, 0.316, 0.61, 0.318, '255,224,155', 0.373],
    ]) {
      const k = (t - at) / span
      if (Math.abs(k) > 1) continue
      const x = W * (X + 0.14 * k),
        y = H * Y,
        r = M * (0.53 + 0.346 * (1 - Math.abs(k)))
      const g = c.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, 'rgb(' + rgb + ')')
      g.addColorStop(0.314, 'rgba(' + rgb + ',.58)')
      g.addColorStop(1, 'rgba(' + rgb + ',0)')
      c.save()
      c.globalCompositeOperation = 'screen'
      c.globalAlpha = amp * (1 - k * k) ** 2
      c.fillStyle = g
      c.fillRect(0, 0, W, H)
      c.restore()
    }
    const stop = fade(t, 25.117, 25.357) * fade(t, 25.757, 25.357)
    if (stop) {
      c.fillStyle = 'rgba(3,10,19,' + stop * 0.946 + ')'
      c.fillRect(0, 0, W, H)
    }
  }
  function shoot(samples, mode = '') {
    const { T: t } = samples[0]
    c.setTransform(1, 0, 0, 1, 0, 0)
    for (let i = 0; i < samples.length; i++) {
      const a = samples[i]
      s.draw(a.time, a.weights, a.v)
      c.globalAlpha = 1 / (i + 1)
      c.drawImage(stage, 0, 0, W, H)
    }
    c.globalAlpha = 1
    c.drawImage(edge, 0, 0, W, H)
    if (mode !== 'clean') {
      transition(t)
      if (mode !== 'cover') caption(t)
      title(t, mode === 'cover')
      if (t > 59.593 && mode !== 'cover') {
        c.fillStyle = 'rgba(4,11,19,' + fade(t, 59.593, 59.99) + ')'
        c.fillRect(0, 0, W, H)
      }
    }
    const { figures, aim, H: span, triangles } = s.inspect()
    return {
      figures,
      aim,
      span,
      triangles,
      frame: paper.toDataURL('image/jpeg', preview ? 0.942 : mode === 'cover' ? 0.988 : 0.97).split(',')[1],
    }
  }
  window.shootFold = shoot
}
