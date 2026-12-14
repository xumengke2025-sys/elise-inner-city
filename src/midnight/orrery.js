import { T, PI, TAU, Kit, group, canvasTex, rng, flat } from '../atelier.js'
import { I, G, J, R, xy, star } from './sculpt.js'
import { batch } from './press.js'

// An engraved astrolabe cut once, then turned as an independent layer of sky.
export function starChart() {
  const tex = canvasTex(2048, 2048, (c) => {
    c.translate(1024, 1024)
    const random = rng(1786)
    function line(points, width = 1, a = 0.65, closed = false) {
      c.globalAlpha = a
      c.strokeStyle = '#fff'
      c.lineWidth = width
      c.beginPath()
      for (const [x, y] of points) c.lineTo(x, y)
      if (closed) c.closePath()
      c.stroke()
    }
    function orbit(x, y, r, w = 1, alpha = 0.7) {
      c.globalAlpha = alpha
      c.strokeStyle = '#fff'
      c.lineWidth = w
      c.beginPath()
      c.arc(x, y, r, 0, TAU)
      c.stroke()
    }
    const ray = (r, a) => [Math.cos(a) * r, Math.sin(a) * r]
    const sun = (x, y, s, a) => {
      c.globalAlpha = a
      c.fillStyle = '#fff'
      c.beginPath()
      for (let k = 0; k < 16; k++) {
        const [u, v] = ray(s * (k % 2 ? 0.15 : k % 4 ? 0.46 : 1), (k * PI) / 8)
        c.lineTo(x + u, y + v)
      }
      c.fill()
    }
    for (const r of [473, 481, 530, 536, 552, 650, 761, 768, 819, 978])
      orbit(0, 0, r, r === 536 ? 2 : 1.15, r === 978 ? 0.26 : 0.68)
    for (let i = 0; i < 360; i++) {
      const a = (i * PI) / 180
      line([ray(484, a), ray(i % 30 === 0 ? 529 : i % 5 === 0 ? 511 : 496, a)], i % 5 === 0 ? 2 : 1, 0.68)
      if (i % 5 === 0) line([ray(763, a), ray(i % 30 === 0 ? 800 : 776, a)], 1.25, 0.66)
      if (i % 30 === 0) {
        line([ray(550, a), ray(975, a)], 1, 0.38)
        const [x, y] = ray(652, a)
        orbit(x, y, 22, 1.6, 0.87)
        sun(x, y, 35, 1)
        orbit(...ray(818, a), 8, 2, 0.9)
        const [ox, oy] = ray(395, a)
        orbit(ox, oy, 367, 1, 0.28)
      }
    }
    for (let i = 0; i < 24; i++) {
      const a = ((i + 0.5) * PI) / 12
      const [x, y] = ray(542, a)
      sun(x, y, i % 2 ? 14 : 9, 0.86)
    }
    for (let i = 0; i < 300; i++) {
      const [x, y] = ray(random(410, 991), random(0, TAU))
      if (i % 9 === 0) sun(x, y, random(7, 20), 0.9)
      else orbit(x, y, random(0.65, 2.2), 1.4, random(0.3, 0.88))
    }
    for (let i = 0; i < 16; i++) {
      let angle = random(0, TAU),
        r = random(588, 832)
      const chain = []
      for (let j = 0; j < 5; j++) {
        const q = ray(r, angle)
        chain.push(q)
        sun(...q, j % 3 === 0 ? 12 : 6, 0.96)
        angle += random(0.022, 0.102)
        r += random(-62, 62)
      }
      line(chain, 1.25, 0.74)
    }
  })
  tex.anisotropy = 1
  return tex
}

// The city rests on a pocket-watch movement. Project the ring to the same
// ellipse as its quays and keep it below the canal.
export function foundation(stage, moves) {
  const base = group(stage, 0, -4.37, -1.55)
  base.scale.z = 0.86
  const k = new Kit()
  // Raised enamel bezel just below the waterline, with gilded minute marks.
  k.cyl(I, 0, 0.78, 0, 21.55, 1.45, 1, 144)
  k.cyl(J, 0, 0.88, 0, 21.6, 1.01, 1, 144, 0, flat)
  for (const h of [0.28, 1.46]) k.cyl(G, 0, h, 0, 21.7, 0.085, 1, 144, 0, flat)
  for (let i = 0; i < 144; i++) {
    k.at(0, 0, 0, (i * TAU) / 144, () => {
      const major = i % 12 === 0
      if (major) {
        k.cyl(I, 0, 0.86, 21.7, 0.89, 0.18, 1, 24, xy, flat)
        k.ring(G, 0, 0.86, 21.83, 0.77, 0.065, 0, flat)
        star(k, 0, 0.86, 21.88, 0.71, G)
        k.cyl(R, 0, 0.86, 21.9, 0.18, 0.12, 1, 8, xy, flat)
      } else if (i % 3 === 0) {
        k.box(G, 0, 0.86, 21.62, 0.32, 0.32, 0.075, [0, 0, PI / 4], flat)
      } else {
        k.box(G, 0, 0.86, 21.62, 0.052, i % 2 ? 0.31 : 0.62, 0.09, 0, flat)
      }
    })
  }
  k.cyl(I, 0, -0.16, 0, 21.6, 0.54, 1.014, 112)
  k.cyl(G, 0, -0.47, 0, 21.46, 0.13, 1.016, 112, 0, flat)
  k.cyl(J, 0, -0.92, 0, 20.2, 0.79, 1.07, 112)
  k.cyl(I, 0, -1.6, 0, 17.02, 0.61, 1.15, 112)
  k.cyl(G, 0, -1.91, 0, 16.3, 0.09, 1.04, 112, 0, flat)
  k.cyl(I, 0, -2.32, 0, 13.75, 0.81, 1.21, 112)
  for (let i = 0; i < 144; i++) {
    k.at(0, 0, 0, (i * TAU) / 144, () => {
      k.box(
        i % 12 === 0 ? R : G,
        0,
        -0.126,
        21.84,
        i % 12 === 0 ? 0.25 : 0.077,
        i % 6 === 0 ? 0.46 : 0.21,
        0.12,
        0,
        flat,
      )
      if (i % 12 === 0) {
        k.box(I, 0, -0.98, 20.85, 0.9, 0.94, 0.52)
        k.rock(G, 0, -0.95, 21.14, 0.38, 0.36, 0.27)
      }
      if (i % 4 === 0) k.box(G, 0, -1.44, 20.11, 0.36, 0.09, 0.21, 0, flat)
    })
  }
  batch(k.finish(base, false))
  const wheel = group(base, 0, -2.16, 0)
  const rim = new Kit()
  for (let i = 0; i < 96; i++)
    rim.at(0, 0, 0, (i * TAU) / 96, () => rim.box(i % 4 ? I : G, 0, 0, 16.36, 0.52, 0.42, 0.73))
  batch(rim.finish(wheel, false))
  const spindle = new Kit()
  spindle.cyl(G, 0, -2.87, 0, 5.12, 0.48, 2.64, 64)
  spindle.cyl(I, 0, -3.36, 0, 3.6, 0.55, 1.63, 40)
  spindle.cyl(G, 0, -4.11, 0, 1.19, 1.15, 2.2, 36)
  spindle.ring(I, 0, -5.32, 0, 1.13, 0.2)
  spindle.rock(R, 0, -5.5, 0, 0.72, 1.79, 0.72)
  batch(spindle.finish(base, false))
  moves.push((time) => (wheel.rotation.y = time * 0.043))
}
