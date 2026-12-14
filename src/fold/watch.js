import { T, PI, TAU, v, group, rng } from '../atelier.js'
import {
  Paper,
  part,
  ring,
  black,
  ink,
  slate,
  blue,
  jade,
  gold,
  leaf,
  brass,
  white,
  cream,
  peach,
  rose,
  red,
  wine,
  lamp,
  ivory,
  mint,
  shine,
  xy,
} from './paper.js'
import { streetlight } from './architecture.js'
import { phase, ease } from './feelings.js'

export const floor = 1.59,
  deck = 4.29,
  edge = 12.24
export function cog(r = 1, n = 24, c = gold) {
  const k = new Paper()
  k.cyl(ink, 0, 0, 0, r * 0.26, r * 0.18, 1, n)
  k.cyl(leaf, 0, 0, 0, r * 0.164, r * 0.21, 1, n)
  k.cyl(wine, 0, 0, 0, r * 0.091, r * 0.23, 1, n)
  for (let i = 0; i < 6; i++)
    k.at(0, 0, 0, (i * TAU) / 6, () => {
      k.box(c, 0, 0, r * 0.481, r * 0.087, 0.085 * r, r * 0.587)
      k.box(ink, 0, 0, r * 0.533, r * 0.019, 0.09 * r, r * 0.558)
    })
  for (let i = 0; i < n; i++)
    k.at(0, 0, 0, (i * TAU) / n, () => {
      k.box(c, 0, 0, r * 0.945, (r * 2.87) / n, r * 0.08, r * 0.173)
    })
  for (let s of [-1, 1]) k.wedge(c, 0.722 * r, 0.905 * r, s * 0.051 * r, 0, TAU, n)
  for (let r0 of [0.722, 0.905]) k.rim(c, r * r0, -r * 0.051, r * 0.102, 0, TAU, n)
  return k.geo()
}
function medallion(k, x, y, z, r) {
  k.at(x, y, z, 0, () => {
    k.cyl(gold, 0, 0, 0, r, 0.094, 1, 16, xy)
    k.cyl(ink, 0, 0, 0.055, r * 0.817, 0.05, 1, 16, xy)
    k.star(leaf, 0, 0, 0.105, r * 0.766, 8)
    k.kite(red, 0, 0, 0.116, r * 0.165, r * 0.243)
  })
}
export function pocket(parent) {
  const main = group(parent, 0, floor, 0)
  const k = new Paper()
  for (const [y, r, h, c] of [
    [-0.054, 3.143, 0.107, white],
    [-0.166, 3.24, 0.137, gold],
    [-0.301, 3.19, 0.154, ink],
    [-0.476, 3.225, 0.179, brass],
    [-0.942, 3.169, 0.801, slate],
    [-1.323, 3.22, 0.103, leaf],
    [-1.501, 3.027, 0.231, ink],
    [-1.694, 2.93, 0.154, gold],
  ]) {
    k.cyl(c, 0, y, 0, r, h, 1, 96)
  }
  k.cyl(blue, 0, -1.996, 0, 2.22, 0.612, 1.278, 48)
  k.cyl(leaf, 0, -2.396, 0, 1.581, 0.263, 1.429, 32)
  k.cyl(black, 0, -2.689, 0, 1.218, 0.404, 1.329, 32)
  k.cyl(gold, 0, -3.021, 0, 0.653, 0.369, 2, 24)
  k.cyl(ink, 0, -3.427, 0, 0.258, 0.52, 2.751, 16)
  k.ring(gold, 0, -4.07, 0, 0.438, 0.077)
  k.rock(red, 0, -4.036, 0, 0.396, 0.536, 0.396)
  for (let i = 0; i < 16; i++)
    k.at(0, 0, 0, (TAU * i) / 16, () => {
      medallion(k, 0, -0.952, 3.17, 0.278)
      k.box(leaf, 0.516, -0.94, 3.156, 0.031, 0.522, 0.051)
    })
  for (const [r, h, c] of [
    [0.19, 0.024, gold],
    [0.91, 0.031, ink],
    [0.98, 0.025, gold],
    [1.21, 0.016, brass],
    [2.536, 0.011, gold],
    [2.617, 0.025, ink],
    [2.984, 0.019, brass],
    [3.078, 0.05, slate],
  ]) {
    k.wedge(c, r - h, r + h, 0.002, 0, TAU, 96)
  }
  for (let i = 0; i < 120; i++) {
    k.at(0, 0, 0, (i * TAU) / 120, () => {
      k.box(
        i % 10 ? ink : red,
        0,
        0.007,
        2.824,
        i % 10 ? 0.016 : 0.062,
        0.012,
        i % 10 === 0 ? 0.281 : i % 5 ? 0.108 : 0.207,
      )
      if (i % 10 === 0) {
        k.rod(gold, [0, 0.005, 1.29], [0, 0.005, 2.431], 0.008, 4)
        k.rock(leaf, 0, 0.021, 2.469, 0.083, 0.047, 0.083)
      }
    })
  }
  for (let i = 0; i < 8; i++) {
    k.at(0, 0, 0, (TAU * (i + 0.5)) / 8, () => {
      k.triangles(ink, [
        [0, 0.014, 0.89],
        [0.168, 0.014, 0],
        [0, 0.014, 0],
      ])
      k.triangles(gold, [
        [0, 0.014, 0.89],
        [-0.168, 0.014, 0],
        [0, 0.014, 0],
      ])
      streetlight(k, 0, 0.02, 2.978, 0.547)
    })
  }
  k.cyl(red, 0, 0.013, 0, 0.142, 0.023, 1, 12)
  k.end(main)
  const wheel = part(main, cog(3.52, 64, gold))
  wheel.position.y = -1.48
  const pointer = group(main, 0, 0.021, 0)
  const hand = new Paper()
  hand.at(0, 0, 0, [PI / 2, 0, 0], () => hand.kite(wine, 0, 0, 0, 0.08, 1))
  hand.rod(red, [0, 0, -0.3], [0, 0, 1.01], 0.025, 6)
  hand.end(pointer, false)
  const rings = []
  for (let i = 0; i < 4; i++) {
    const q = ring(main, 1, i % 2 ? leaf : shine, 0.004)
    rings.push(q)
  }
  return (t, w, clock) => {
    wheel.rotation.y = clock * 0.196
    pointer.rotation.y = -clock * 0.381
    rings.forEach((r, j) => {
      const f = (j * 0.25 + t * 0.135) % 1
      r.visible = w.still > 0.03
      r.scale.setScalar(3.64 + f * 10 * w.still)
      r.position.y = -1.65 + 0.28 * Math.sin(f * PI)
    })
  }
}
const half = PI / 8 - 0.012
const width = (r) => Math.tan(half) * r
// Both sides of a signature are visible in the folded state.
export function page(i) {
  const k = new Paper(),
    a = deck,
    b = edge
  function side(s) {
    const x0 = s * a * Math.sin(half),
      x1 = s * b * Math.sin(half)
    const z0 = a * (Math.cos(half) - 1),
      z1 = b * Math.cos(half) - a
    let top = 0.005
    for (const [c, h] of [
      [cream, 0.19],
      [slate, 0.043],
      [white, 0.125],
      [gold, 0.06],
      [ink, 0.57],
      [gold, 0.035],
      [white, 0.198],
      [brass, 0.057],
    ]) {
      k.quad(c, [x0, top, z0], [x1, top, z1], [x1, top - h, z1], [x0, top - h, z0])
      top -= h
    }
    k.rod(leaf, [x0, 0.016, z0], [x1, 0.016, z1], 0.034)
    for (let j = 0; j < 5; j++) {
      const u = (j + 0.5) / 5,
        x = x0 + (x1 - x0) * u,
        z = z0 + (z1 - z0) * u
      k.at(x, -0.74, z, s * half + s * PI * 0.5, () => {
        k.kite(gold, 0, 0, 0.021, 0.39, 0.21)
        k.kite(red, 0, 0, 0.027, 0.27, 0.131)
      })
    }
  }
  side(-1)
  side(1)
  k.wedge(white, a, b, 0, -half, half, 16, a)
  k.wedge(ink, a, b, -1.292, -half, half, 16, a)
  for (let r of [a, b]) {
    for (const [c, y, h] of [
      [cream, -0.135, 0.131],
      [ink, -0.214, 0.08],
      [leaf, -0.28, 0.07],
      [slate, -1.107, 0.829],
      [gold, -1.163, 0.056],
      [red, -1.201, 0.048],
      [ink, -1.295, 0.094],
    ])
      k.rim(c, r, y, h, -half, half, 16, a)
  }
  for (let r of [a + 0.094, a + 0.252, 8.47, 8.618, 9.283, b - 0.443, b - 0.129]) {
    k.wedge(r > 10 ? gold : brass, r, r + 0.039, 0.008, -half, half, 16, a)
  }
  for (const s of [-1, 1]) k.box(gold, 0.54 * s, 0.004, 3.926, 0.026, 0.014, 7.228)
  for (let j = 0; j < 23; j++) {
    k.at(0, 0, -a, ((j - 11) * half) / 11.6, () => {
      const z = b + 0.003
      if (j % 4 === 3) {
        medallion(k, 0, -0.681, z, 0.318)
      } else {
        k.box(leaf, 0, -0.688, z, 0.035, j % 2 ? 0.379 : 0.601, 0.037)
        k.kite(gold, 0, -0.703, z + 0.028, 0.083, 0.141)
      }
      k.box(j % 4 ? ink : red, 0, 0.017, b - 0.256, 0.056, 0.023, 0.152)
    })
  }
  for (let j = 0; j < 4; j++)
    k.at(0, 0, -a, (j - 1.5) * half * 0.5, () => {
      const r = b - 0.06
      k.cyl(cream, 0, 0.078, r, 0.085, 0.165, 1, 6)
      k.rock(gold, 0, 0.213, r, 0.138, 0.186, 0.138)
      if (j === 1 || j === 2) streetlight(k, 0, 0.042, r - 0.42, 0.612)
    })
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) streetlight(k, s * 0.557, 0.013, 0.62 + j * 2.358, 0.756)
    for (let j = 0; j < 8; j++)
      k.box(j % 3 ? cream : gold, 0.253 * s, 0.005, 0.315 + j * 0.443, 0.343, 0.016, 0.035)
  }
  // Faceted underside. Every pleat shares its edges with the next one.
  const apex = [0, -(i % 2 ? 3.45 : 3.05), 4.68]
  for (let j = 0; j < 12; j++) {
    const p = (l, r) => [r * Math.sin(half * (l / 6 - 1)), -1.29, r * Math.cos(half * (l / 6 - 1)) - a]
    k.triangles([slate, blue, ink, blue][j % 4], [p(j, b), p(j + 1, b), apex])
    k.triangles(j % 2 ? brass : ink, [p(j, a), p(j + 1, a), apex])
    if (!j || j === 11) k.triangles(ink, [p(j ? 12 : 0, a), p(j ? 12 : 0, b), apex])
    if (j % 3 === 0) k.rod(gold, p(j, b), apex, 0.019, 4)
  }
  k.rock(leaf, apex[0], apex[1], apex[2], 0.351, 0.442, 0.351)
  return k.geo()
}
export function bridges(parent) {
  const leaves = []
  for (let j = 0; j < 2; j++) {
    const k = new Paper()
    // Local Z is one board. Angles and length follow its two endpoints.
    k.box(white, 0, -0.052, 0.5, 1.125, 0.119, 1)
    k.box(ink, 0, -0.146, 0.5, 1.211, 0.061, 1)
    for (const s of [-1, 1]) {
      k.box(gold, s * 0.499, 0.017, 0.5, 0.035, 0.024, 1)
      k.box(slate, s * 0.536, -0.181, 0.5, 0.074, 0.22, 1)
      for (let i = 0; i < 3; i++) k.cyl(ink, s * 0.53, 0.182, (i + 0.5) / 3, 0.03, 0.36, 1, 6)
      k.box(gold, s * 0.531, 0.353, 0.5, 0.045, 0.043, 1)
      k.box(gold, s * 0.531, 0.155, 0.5, 0.035, 0.033, 1)
    }
    for (let i = 0; i < 5; i++) k.box(cream, 0, 0.01, (i + 0.5) / 5, 0.921, 0.012, 0.023)
    k.cyl(leaf, 0, -0.12, 0.962, 0.076, 1.271, 1, 8, [0, 0, PI / 2])
    leaves.push(k.end(parent))
  }
  return (out, up, fold) => {
    const dz = out - 3.1,
      dy = up - floor
    const halfLength = 0.5 * Math.hypot(dz, dy)
    for (let j = 0; j < 2; j++) {
      const l = leaves[j]
      l.position.set(0, j ? up : floor, j ? out : 3.1)
      l.scale.z = halfLength * (1 - fold) + 0.984 * fold
      const pitch = Math.atan2(dy, dz)
      l.rotation.set((j ? pitch : -pitch) * (1 - fold) + fold * 1.45, j ? PI : 0, 0, 'YXZ')
    }
  }
}
