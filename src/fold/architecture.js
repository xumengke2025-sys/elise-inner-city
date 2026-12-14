import { T, PI, TAU, rng, group, v } from '../atelier.js'
import {
  Paper,
  part,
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
const pick = (r, arr) => arr[Math.floor(r() * arr.length)]
function portico(k, x, y, z, w, h, frame, window, arch = false, cross = false) {
  const r = w / 2,
    hh = h - (arch ? r : 0)
  k.box(frame, x, y + hh * 0.5, z, w + 0.063, hh + 0.09, 0.039)
  if (arch) k.cyl(frame, x, y + hh, z, r + 0.031, 0.038, 1, 8, xy)
  if (arch) k.cyl(window, x, y + hh, z + 0.024, r, 0.023, 1, 8, xy)
  k.box(window, x, y + hh * 0.5, z + 0.026, w, hh, 0.025)
  if (cross) {
    k.box(ink, x, y + h * 0.5, z + 0.044, 0.019, h, 0.014)
    k.box(ink, x, y + hh * 0.61, z + 0.044, w, 0.022, 0.014)
  }
  k.box(cream, x, y - 0.041, z + 0.026, w + 0.123, 0.064, 0.117)
}
function shutter(k, x, y, z, w, h, c) {
  for (const s of [-1, 1]) k.box(c, x + s * w * 0.767, y + h * 0.5, z + 0.01, w * 0.328, h, 0.032)
}
function chimney(k, x, y, z) {
  k.box(cream, x, y, z, 0.16, 0.67, 0.14)
  k.box(wine, x, y + 0.292, z, 0.219, 0.095, 0.186)
  k.cyl(ink, x, y + 0.396, z, 0.057, 0.134, 0.88, 6)
}
function dormer(k, x, y, z, w, c) {
  k.box(white, x, y, z, w, 0.35, 0.31)
  k.box(ink, x, y, z + 0.162, 0.48 * w, 0.24, 0.03)
  k.roof(c, x, y + 0.26, z, w + 0.092, 0.192, 0.45, 0.03, 0.87)
}
function flag(k, x, y, z, h, sign = 1, c = red) {
  k.cyl(gold, x, y + h * 0.5, z, 0.018, h, 1, 5)
  k.rock(leaf, x, y + h, z, 0.098, 0.146, 0.098)
  k.triangles(c, [
    [x, y + h * 0.93, z],
    [x + sign * h * 0.59, y + h * 0.825, z + 0.13],
    [x, y + h * 0.62, z],
    [x, y + h * 0.62, z],
    [x + sign * h * 0.59, y + h * 0.825, z + 0.13],
    [x + sign * h * 0.52, y + h * 0.58, z + 0.05],
    [x + sign * h * 0.59, y + h * 0.825, z + 0.13],
    [x + sign * h * 1.01, y + h * 0.773, z - 0.085],
    [x + sign * h * 0.52, y + h * 0.58, z + 0.05],
  ])
}
export function house(type) {
  const r = rng(20016 + type * 17137)
  const k = new Paper()
  const c = pick(r, [red, red, slate, blue, wine]),
    stone = pick(r, [cream, white, white, ivory, peach, mint])
  const floor = 0.72,
    stories = (type % 3) + 2
  const h = stories * floor + 0.16,
    W = 1.48,
    D = 1.47
  k.box(brass, 0, 0.076, 0, W + 0.112, 0.152, D + 0.105)
  k.box(stone, 0, h * 0.5, 0, W, h, D)
  k.box(cream, 0, 0.204, 0, W + 0.057, 0.1, D + 0.057)
  k.box(ink, 0, h - 0.071, 0, W + 0.112, 0.078, D + 0.112)
  k.box(white, 0, h, 0, W + 0.19, 0.082, D + 0.19)
  const roofH = r(0.742, 1.23)
  if (type % 3 === 2) {
    k.roof(c, 0, h + roofH * 0.5, 0, W + 0.205, roofH, D + 0.213, 0.057, 0.942)
    k.roof(white, 0, h + roofH * 0.52, 0.045, W + 0.16, roofH * 0.968, D + 0.132, 0.004, 0.977)
    k.box(ink, 0, h + roofH, 0, 0.103, 0.078, D + 0.27)
    k.cyl(ink, 0, h + 0.32, D * 0.5 + 0.108, 0.144, 0.065, 1, 12, xy)
    k.cyl(gold, 0, h + 0.32, D * 0.5 + 0.147, 0.089, 0.025, 1, 10, xy)
  } else {
    k.roof(c, 0, h + 0.334 * roofH, 0, W + 0.192, 0.668 * roofH, D + 0.16, 0.75, 0.578)
    k.roof(c, 0, h + 0.829 * roofH, 0, (W + 0.192) * 0.75, roofH * 0.339, (D + 0.16) * 0.578, 0.83, 0.049)
    k.box(ink, 0, h + roofH, 0, W * 0.73, 0.08, 0.122)
    for (const side of [-1, 1])
      k.at(0, 0, 0, side === 1 ? 0 : PI, () => {
        for (const x of [-0.36, 0.36]) dormer(k, x, h + 0.19, 0.64, 0.326, c)
      })
  }
  chimney(k, 0.495, h + 0.634 * roofH, 0.128)
  for (let j = 0; j < 4; j++)
    k.at(0, 0, 0, (j * PI) / 2, () => {
      const z = j % 2 ? W * 0.5 : D * 0.5
      const count = j % 2 ? 2 : type % 4 ? 3 : 2
      for (let i = 0; i < stories; i++)
        for (let u = 0; u < count; u++) {
          const x = (u + 0.5 - count * 0.5) * (count === 2 ? 0.638 : 0.453)
          const y = i * floor + 0.242
          const door = i === 0 && u === (count === 2 ? 0 : 1) && !(j % 2)
          if (door) {
            portico(k, x, 0.062, z + 0.016, 0.26, 0.576, cream, ink, true)
            k.box(c, x, 0.285, z + 0.064, 0.197, 0.407, 0.034)
            k.rock(leaf, x + 0.061, 0.273, z + 0.101, 0.046, 0.05, 0.04)
            k.box(cream, x, 0.069, z + 0.098, 0.439, 0.137, 0.22)
          } else {
            const lit = r() > 0.4
            if (j === 0 || j === 1) {
              portico(
                k,
                x,
                y,
                z + 0.014,
                0.202,
                0.368,
                ink,
                lit ? lamp : black,
                type % 5 === 0 && i === 0,
                lit && j === 0,
              )
              if (count === 2) shutter(k, x, y, z + 0.003, 0.21, 0.368, c)
            } else {
              k.box(ink, x, y + 0.178, z + 0.004, 0.245, 0.409, 0.046)
              if (lit) k.box(lamp, x, y + 0.178, z + 0.032, 0.182, 0.317, 0.025)
            }
          }
        }
      if (type % 4 === 1 && j === 0) {
        for (let i = -4; i <= 4; i++)
          k.box(i % 2 ? white : c, 0.143 * i, 0.81, z + 0.207, 0.143, 0.055, 0.443, [0.34, 0, 0])
        k.box(gold, 0, 0.718, z + 0.417, 1.36, 0.045, 0.049)
      }
      if (type % 3 === 1 && j === 0) {
        k.box(ink, 0, 0.836, z + 0.133, 1.25, 0.069, 0.266)
        k.box(ink, 0, 1.083, z + 0.236, 1.242, 0.034, 0.036)
        for (let i = -4; i <= 4; i++) k.box(black, 0.148 * i, 0.948, z + 0.238, 0.022, 0.254, 0.028)
      }
    })
  if (type % 5 === 0) flag(k, -0.27, h + roofH, 0, 0.71)
  const geometry = k.geo()
  geometry.userData.ridge = h + roofH
  return geometry
}
function lantern(k, x, y, z, h, w, c, n = 8) {
  k.cyl(white, x, y + 0.46 * h, z, w * 0.732, 0.93 * h, 1, n)
  k.cyl(gold, x, y + 0.09 * h, z, w * 0.91, 0.081 * h, 1, n)
  for (let i = 0; i < n; i++)
    k.at(x, y, z, (i * TAU) / n, () => {
      k.box(ink, 0, 0.53 * h, w * 0.677, w * 0.323, 0.58 * h, w * 0.08)
      k.box(lamp, 0, 0.53 * h, w * 0.714, w * 0.204, 0.443 * h, w * 0.036)
    })
  k.cyl(black, x, y + h * 0.918, z, w * 0.965, h * 0.146, 1, n)
  k.cyl(leaf, x, y + h * 0.991, z, w * 0.989, 0.053, 1, n)
  k.cyl(c, x, y + 1.4 * h, z, w, 0.78 * h, 0.053, n)
  k.cyl(gold, x, y + 1.85 * h, z, 0.021, 0.47 * h, 1, 5)
  k.rock(leaf, x, y + 1.815 * h, z, 0.14, 0.24, 0.14)
}
function cupola(k, x, y, z, r, c) {
  k.cyl(cream, x, y + 0.253 * r, z, r * 0.96, 0.512 * r, 1, 16)
  for (let j = 0; j < 16; j++)
    k.at(x, y, z, (j * PI) / 8, () => {
      k.box(white, 0, 0.266 * r, r * 0.943, 0.147 * r, 0.529 * r, 0.093 * r)
      k.box(blue, 0.173 * r, 0.293 * r, r * 0.93, 0.123 * r, 0.302 * r, 0.032 * r)
    })
  k.cyl(gold, x, y + 0.53 * r, z, 1.04 * r, 0.08 * r, 1, 24)
  k.cyl(ink, x, y + 0.619 * r, z, 1.078 * r, 0.106 * r, 1, 24)
  const profile = [
    [0.66, 1.034],
    [0.89, 1.025],
    [1.16, 0.936],
    [1.419, 0.729],
    [1.601, 0.416],
    [1.634, 0.251],
  ]
  for (let i = 1; i < profile.length; i++) {
    const [a, b] = profile[i - 1],
      [d, e] = profile[i]
    k.cyl(c, x, y + (a + d) * r * 0.5, z, r * b, r * (d - a), e / b, 24)
    for (let j = 0; j < 12; j++)
      k.at(x, y, z, (j * PI) / 6, () => {
        k.rod(gold, [0, a * r, b * r], [0, d * r, e * r], 0.023 * r, 4)
      })
  }
  k.cyl(gold, x, y + 1.67 * r, z, r * 0.348, 0.112 * r, 1, 12)
  lantern(k, x, y + 1.72 * r, z, 0.47 * r, 0.273 * r, c)
}
export function belfry(parent) {
  const tower = group(parent),
    k = new Paper(),
    hands = []
  k.box(cream, 0, 0.14, 0, 2.13, 0.28, 1.89)
  k.box(white, 0, 2.02, 0, 1.91, 3.94, 1.69)
  for (let i = 0; i < 4; i++)
    k.at(0, 0, 0, (i * PI) / 2, () => {
      const Z = i % 2 ? 0.96 : 0.85
      for (const s of [-1, 1]) {
        k.box(cream, s * (i % 2 ? 0.72 : 0.84), 2, Z, 0.152, 4, 0.116)
        k.box(gold, s * (i % 2 ? 0.72 : 0.84), 3.31, Z + 0.071, 0.037, 0.664, 0.06)
        k.box(cream, 0.62 * s, 1.18, Z, 0.13, 2.19, 0.21)
      }
      portico(k, 0, 0.065, Z + 0.072, 0.67, 1.806, brass, slate, true)
      portico(k, 0, 0.026, Z + 0.122, 0.48, 1.593, gold, ink, true)
      k.box(gold, 0, 0.65, Z + 0.193, 0.046, 1.192, 0.03)
      k.cyl(gold, 0, 3.055, Z + 0.052, 0.789, 0.154, 1, 48, xy)
      k.cyl(black, 0, 3.055, Z + 0.136, 0.713, 0.066, 1, 48, xy)
      k.cyl(lamp, 0, 3.055, Z + 0.182, 0.655, 0.063, 1, 48, xy)
      k.cyl(white, 0, 3.055, Z + 0.22, 0.56, 0.028, 1, 48, xy)
      k.cyl(cream, 0, 3.055, Z + 0.245, 0.411, 0.034, 1, 40, xy)
      k.star(gold, 0, 3.055, Z + 0.266, 0.396, 8)
      for (let j = 0; j < 12; j++)
        k.at(0, 3.055, Z + 0.26, [0, 0, (j * TAU) / 12], () => {
          k.box(ink, 0, 0.518, 0, j % 3 ? 0.037 : 0.077, 0.128, 0.035)
        })
      const g = group(tower)
      g.rotation.y = (i * PI) / 2
      const h = group(g, 0, 3.055, Z + 0.315)
      const q = new Paper()
      q.box(ink, 0, 0.185, 0, 0.052, 0.742, 0.046)
      q.kite(black, 0, 0.471, 0.03, 0.079, 0.104)
      q.rod(black, [0, 0, 0.044], [-0.31, 0.131, 0.044], 0.04)
      q.cyl(wine, 0, 0, 0.067, 0.09, 0.05, 1, 8, xy)
      q.end(h)
      hands.push(h)
    })
  for (const [y, col] of [
    [2.122, ink],
    [2.223, gold],
    [3.93, ink],
    [4.033, gold],
  ])
    k.box(col, 0, y, 0, 2.283, 0.113, 2.05)
  for (const s of [-1, 1]) {
    k.cyl(white, s * 1.12, 1.276, 0.196, 0.389, 2.539, 1, 8)
    k.cyl(red, s * 1.12, 2.986, 0.196, 0.45, 0.957, 0.028, 8)
    lantern(k, s * 1.09, 3.46, 0.196, 0.68, 0.322, slate)
  }
  k.roof(blue, 0, 4.31, 0, 2.32, 0.512, 2.11, 0.74, 0.74)
  cupola(k, 0, 4.539, 0, 0.902, blue)
  k.star(shine, 0, 7.141, 0, 0.443, 8)
  k.end(tower)
  return { tower, hands }
}
export function landmark(type) {
  const k = new Paper(),
    col = [slate, red, blue, slate][type % 4]
  if (type % 2) {
    k.cyl(cream, 0, 1.58, 0, 0.756, 3.16, 1, 8)
    k.cyl(slate, 0, 2.56, 0, 0.828, 0.15, 1, 8)
    for (let j = 0; j < 8; j++)
      k.at(0, 0, 0, (j * PI) / 4 + PI / 8, () => {
        k.box(ink, 0, 1.483, 0.714, 0.238, 1.219, 0.074)
        k.box(lamp, 0, 1.483, 0.759, 0.141, 1.093, 0.04)
        k.box(gold, 0, 1.483, 0.796, 0.034, 1.155, 0.049)
        k.box(white, 0.242, 1.453, 0.719, 0.139, 2.836, 0.127)
      })
    lantern(k, 0, 2.84, 0, 1.59, 0.892, col)
    flag(k, 0, 5.85, 0, 0.862, -1)
  } else {
    k.box(white, 0, 1.35, 0, 2.18, 2.7, 1.73)
    for (let i = 0; i < 4; i++)
      k.at(0, 0, 0, (i * PI) / 2, () => {
        const z = i % 2 ? 1.095 : 0.872
        for (let j = -1; j <= 1; j++) {
          portico(k, j * 0.514, 0.832, z, 0.24, 1.312, cream, ink, true)
          portico(k, j * 0.514, 0.885, z + 0.058, 0.17, 1.18, blue, lamp, true, true)
        }
      })
    k.box(gold, 0, 2.594, 0, 2.28, 0.116, 1.846)
    k.box(slate, 0, 2.74, 0, 2.392, 0.191, 1.938)
    cupola(k, 0, 2.795, 0, 0.935, col)
  }
  return k.geo()
}
export function trees() {
  const k = new Paper()
  k.cyl(brass, 0, 0.382, 0, 0.063, 0.754, 0.68, 6)
  for (let i = 0; i < 3; i++) {
    const r = 0.427 - 0.076 * i
    k.rock(i === 2 ? jade : blue, 0, 0.72 + 0.332 * i, 0, r * 1.61, 0.867, r * 1.68, [0, i * 1.96, 0.05])
  }
  k.rock(leaf, 0, 1.758, 0, 0.074, 0.18, 0.076)
  return k.geo()
}
export function streetlight(k, x, y, z, scale = 1) {
  k.at(
    x,
    y,
    z,
    0,
    () => {
      k.cyl(ink, 0, 0.408, 0, 0.038, 0.816, 0.78, 6)
      k.cyl(brass, 0, 0.123, 0, 0.069, 0.244, 0.92, 6)
      k.cyl(gold, 0, 0.791, 0, 0.107, 0.06, 1.19, 6)
      k.cyl(shine, 0, 0.941, 0, 0.11, 0.241, 1.152, 6)
      k.cyl(ink, 0, 1.151, 0, 0.167, 0.21, 0.138, 6)
      k.rock(leaf, 0, 1.241, 0, 0.046, 0.141, 0.046)
    },
    scale,
  )
}
export function aerostat() {
  const k = new Paper()
  const at = (i, j) => {
    const a = (i * PI) / 7,
      t = (j * PI) / 14
    const r = Math.sin(t) * (0.996 + 0.224 * Math.cos(t))
    return [Math.sin(a) * r, Math.cos(t) * 1.378, Math.cos(a) * r]
  }
  for (let i = 0; i < 14; i++) {
    const panels = []
    for (let j = 0; j < 14; j++)
      panels.push(at(i, j), at(i + 1, j), at(i, j + 1), at(i, j + 1), at(i + 1, j), at(i + 1, j + 1))
    k.triangles(i % 2 ? ivory : red, panels)
    if (i % 2 === 0)
      k.rod(
        brass,
        at(i, 10),
        [0.238 * Math.sin((i * PI) / 7), -1.877, 0.238 * Math.cos((i * PI) / 7)],
        0.014,
        4,
      )
  }
  k.cyl(leaf, 0, 0, 0, 1.024, 0.114, 1, 14)
  k.cyl(gold, 0, -1.318, 0, 0.287, 0.115, 0.925, 12)
  k.cyl(brass, 0, -2.02, 0, 0.217, 0.363, 1.327, 8)
  k.cyl(gold, 0, -1.853, 0, 0.32, 0.071, 1, 8)
  flag(k, 0, 1.28, 0, 0.65, -1, slate)
  return k.geo()
}
