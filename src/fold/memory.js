import { TAU, PI, group, v, mix, rng } from '../atelier.js'
import {
  Paper,
  part,
  copies,
  ink,
  slate,
  blue,
  gold,
  leaf,
  brass,
  white,
  cream,
  peach,
  red,
  wine,
  lamp,
  shine,
  xy,
} from './paper.js'
import { phase, unit } from './feelings.js'
import { cog } from './watch.js'

function letter() {
  const k = new Paper()
  const A = [-0.744, -0.48, 0],
    B = [0.744, -0.48, 0],
    C = [0.744, 0.48, 0],
    D = [-0.744, 0.48, 0]
  k.quad(white, A, B, C, D)
  k.rod(brass, A, D, 0.016, 4)
  k.rod(brass, B, C, 0.016, 4)
  for (let j = 0; j < 3; j++)
    k.rod(brass, [-0.32, 0.12 - 0.104 * j, -0.013], [0.36 - 0.063 * j, 0.123 - 0.104 * j, -0.014], 0.016, 4)
  k.box(red, -0.543, 0.306, -0.026, 0.173, 0.171, 0.021)
  k.triangles(cream, [A, D, [0, -0.077, 0.023], B, C, [0, -0.077, 0.023]])
  k.triangles(white, [D, C, [0, -0.15, 0.093]])
  k.rod(gold, A, B, 0.018, 4)
  k.rod(brass, D, [0, -0.15, 0.096], 0.018, 5)
  k.rod(brass, C, [0, -0.15, 0.096], 0.018, 5)
  k.rod(brass, C, D, 0.018, 4)
  k.cyl(red, 0, -0.082, 0.091, 0.127, 0.054, 1.25, 9, xy)
  k.star(gold, 0, -0.082, 0.132, 0.087, 5)
  return k.geo()
}
function book(root, town) {
  const box = group(root, 0, -3.39, 0)
  const r = rng(178655)
  const covers = []
  for (const side of [-1, 1]) {
    const pivot = group(box)
    const stack = new Paper()
    stack.box(wine, side * 8.848, -0.71, 0, 17.721, 0.438, 24.827)
    stack.box(gold, side * 8.867, -0.717, 0, 17.762, 0.109, 24.888)
    stack.box(cream, side * 8.699, -0.141, 0, 17.372, 0.677, 24.14)
    for (let j = 0; j < 12; j++)
      stack.box(j % 3 ? white : brass, side * 8.725, -0.456 + j * 0.053, 0, 17.417, 0.018, 24.199)
    stack.end(pivot, false)
    const Q = new Paper()
    const curve = (x) => 0.832 * (1 - Math.exp(-x * 0.542)) - 0.023 * x
    for (let i = 0; i < 16; i++) {
      const a = i * 1.064,
        b = (i + 1) * 1.064
      const A = side * a,
        B = side * b
      const h = curve(a) + 0.181,
        j = curve(b) + 0.181
      Q.quad(white, [A, h, -11.924], [A, h, 11.924], [B, j, 11.924], [B, j, -11.924])
      for (const s of [-1, 1]) {
        Q.quad(cream, [A, h, 11.924 * s], [A, 0.183, 11.924 * s], [B, 0.183, 11.924 * s], [B, j, 11.924 * s])
        for (const z of [11.344, 11.575]) {
          Q.rod(gold, [A, h + 0.038, z * s], [B, j + 0.038, z * s], 0.031, 4)
        }
      }
    }
    for (const x of [16.31, 16.52]) {
      Q.box(gold, side * x, curve(x) + 0.21, 0, 0.062, 0.054, 23.198)
    }
    for (const s of [-1, 1]) {
      Q.at(side * 15.29, 1.062, s * 10.315, [-PI / 2, 0, 0], () => {
        Q.star(brass, 0, 0, 0, 0.882, 8)
        Q.star(gold, 0, 0, 0.03, 0.621, 8)
      })
    }
    for (let i = 0; i < 36; i++) {
      const z = -8.66 + i * 0.49
      const x0 = i % 4 === 0 ? 12.68 : 11.68
      let x = x0
      while (x < 15.52) {
        const dx = r(0.211, 0.764)
        Q.rod(
          0xaa794d,
          [side * x, curve(x) + 0.23, z],
          [side * (x + dx), curve(x + dx) + 0.23, z + r(-0.037, 0.034)],
          r(0.018, 0.049),
          4,
        )
        x += dx + r(0.12, 0.275)
      }
    }
    Q.end(pivot, false)
    covers.push({ side, pivot })
  }
  const spine = new Paper()
  spine.cyl(wine, 0, -0.346, 0, 0.693, 24.924, 1, 24, xy)
  spine.cyl(gold, 0, -0.352, 0, 0.574, 24.977, 1, 24, xy)
  spine.cyl(wine, 0, -0.347, 0, 0.441, 25.049, 1, 24, xy)
  spine.quad(red, [-0.417, 0.136, 7.72], [0.417, 0.133, 7.72], [0.416, -0.44, 15.35], [-0.416, -0.44, 15.35])
  spine.triangles(wine, [
    [-0.416, -0.44, 15.35],
    [0.416, -0.44, 15.35],
    [-0.415, -0.784, 16.637],
  ])
  spine.end(box, false)
  const mail = copies(root, letter(), 62, false)
  const random = Array.from({ length: 62 }, (_, j) => [
    r(0.193, 0.448),
    r(0.126, 0.966),
    r(0.48, 1.32),
    r(0.067, 0.123),
    r(),
  ])
  return (t, w, V) => {
    const h = w.past
    box.visible = h > 0.003
    if (box.visible) {
      box.scale.setScalar(0.934 * phase(h, 0, 0.77))
      box.position.y = -3.165 + 0.132 * Math.sin(t)
      for (const { side, pivot } of covers) {
        pivot.rotation.z = side * (0.123 + 0.945 * (1 - phase(h, 0.212, 0.957)))
      }
    }
    let n = 0
    if (h > 0.002)
      for (let j = 0; j < 62; j++) {
        const [r, dt, g, speed, az] = random[j]
        const f = (dt + t * speed) % 1,
          phi = TAU * az + t * r * 0.518 - (j === 0 ? 0.44 : 0)
        const x = (11.376 + 4 * r) * Math.sin(phi),
          z = (10.23 + 4 * g) * Math.cos(phi)
        const y = -1.85 + 11.834 * f
        const scale = g * phase(h, speed * 3, 0.923) * phase(f, 0, 0.17) * phase(f, 1, 0.784)
        if (V.track === 'letter' && V.id === j) town.marks.letter = [x, y, z]
        mail.set(
          n++,
          x,
          y,
          z,
          0.371 * Math.sin(phi + f * 7),
          phi + 0.43 * Math.sin(dt * 8 + t * r),
          0.47 * Math.sin(dt * 13 + t * r * 2) + 0.18 * Math.cos(phi),
          scale,
        )
      }
    mail.commit(n)
  }
}
function clockHand() {
  const k = new Paper()
  k.box(ink, 0, 0.359, 0, 0.079, 1.369, 0.057)
  k.kite(gold, 0, 0.849, 0.047, 0.131, 0.205)
  k.box(red, 0, 0.29, 0.056, 0.028, 0.932, 0.015)
  k.cyl(leaf, 0, 0, 0.073, 0.178, 0.106, 1, 14, xy)
  k.cyl(red, 0, 0, 0.151, 0.102, 0.051, 1, 12, xy)
  k.ring(ink, 0, -0.43, 0, 0.13, 0.039)
  return k.geo()
}
function escapement(root) {
  const shelf = group(root)
  const gear = [cog(1, 28, gold), cog(1, 24, brass), cog(1, 32, slate)]
  const gears = Array.from({ length: 48 }, (_, i) => part(shelf, gear[i % 3], false))
  const k = new Paper()
  k.ring(ink, 0, 0, 0, 1.14, 0.072)
  k.ring(leaf, 0, 0, 0, 1.097, 0.04)
  k.cyl(cream, 0, 0, -0.101, 1.087, 0.113, 1, 48, xy)
  for (let j = 0; j < 60; j++)
    k.at(0, 0, 0, [0, 0, (j * TAU) / 60], () => {
      k.box(
        j % 15 ? ink : red,
        0,
        0.96,
        0.043,
        j % 5 === 0 ? 0.045 : 0.017,
        j % 5 === 0 ? 0.172 : 0.064,
        0.048,
      )
    })
  k.star(gold, 0, 0, 0.022, 0.758, 12)
  k.ring(wine, 0, 0, 0.052, 0.809, 0.015)
  const face = k.geo(),
    needle = clockHand()
  const dials = []
  for (let j = 0; j < 5; j++) {
    const g = group(shelf)
    part(g, face, false)
    const a = part(g, needle, false),
      b = part(g, needle, false)
    a.position.z = 0.13
    b.position.z = 0.241
    b.scale.setScalar(0.731)
    dials.push({ g, a, b })
  }
  return (t, w) => {
    const rush = w.rush
    shelf.visible = rush > 0.002
    if (!shelf.visible) return
    const size = phase(rush, 0, 0.811)
    for (let j = 0; j < gears.length; j++) {
      const k = j % 3,
        idx = Math.floor(j / 3),
        a = ((idx + 0.5) * TAU) / 16 + 0.142 * t
      const gear = gears[j],
        dir = j % 2 ? 1 : -1
      const R = 12.622 + 0.646 * k + 0.317 * Math.sin(1.75 * t + a)
      const distance = 0.95 + 0.28 * Math.cos(idx * 11)
      gear.position.set(R * Math.sin(a), -1.511 + k * 0.811 + distance * Math.sin(3 * a), R * Math.cos(a))
      gear.rotation.set(
        0.033 * Math.sin(t + a),
        a + dir * (t * 1.511 + k * 0.42),
        0.671 * Math.cos(t * 1.338 + a * 3),
        'ZXY',
      )
      gear.scale.setScalar(size * distance * (1.659 - k * 0.397))
    }
    for (const [i, { g, a, b }] of dials.entries()) {
      const x = [-12.732, -8.442, -3.927, 9.962, 14.219][i]
      const y = [3.65, 6.725, 8.12, 5.667, 3.012][i]
      g.position.set(x * size, y * size + 0.271 * Math.cos(t * 2.6 + i), -4.886 + 0.491 * Math.sin(t + i))
      g.rotation.set(-0.251 + i * 0.033, i % 2 ? -0.301 : 0.325, 0.298 * Math.sin(t * 1.56 + i))
      const q = phase(rush, 0.088 * i, 0.78 + 0.047 * i)
      g.scale.setScalar(q * [2.615, 1.592, 1.977, 2.631, 1.924][i])
      a.rotation.z = -t * (2.136 + i * 0.722) - 0.107 * Math.sin(t * 16)
      b.rotation.z = 0.21 - t * (0.503 + i * 0.166)
    }
  }
}
export function memory(root, town) {
  const letter = book(root, town),
    panic = escapement(root)
  return (t, w, V) => {
    letter(t, w, V)
    panic(t, w)
  }
}
