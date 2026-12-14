// Coordinates in the local frame of the head, independent of the view.
// The eyes and mouth follow the cheeks even at a tangential viewing angle.
import { T, TAU, PI, v, clamp } from '../atelier.js'
const dark = 0x180e0b,
  brown = 0x652016,
  vermilion = 0xc92410,
  pale = 0xffeac2,
  blush = 0xf18342
const sin = Math.sin,
  cos = Math.cos
const U = v(0.63, 0.435, -0.644).normalize(),
  H = v(-0.155, 0.93, 0.48)
H.addScaledVector(U, -H.dot(U)).normalize()
const N = U.clone().cross(H)
const F = (x, y, d) =>
  v(399, 368, 2).addScaledVector(U, x).addScaledVector(H, y).addScaledVector(N, d).toArray()
const cranium = [
  [-192, 2, 2, -8],
  [-171, 71, 67, -10],
  [-144, 99, 95, -6],
  [-95, 120, 120, 0],
  [-57, 125, 130, 2],
  [-25, 122, 128, 2],
  [0, 121, 124, 3],
  [24, 118, 119, 9],
  [46, 106, 103, 20],
  [71, 88, 84, 38],
  [92, 67, 58, 60],
  [108, 47, 39, 74],
  [124, 25, 18, 89],
  [134, 9, 6, 97],
  [138, 0.5, 0.4, 100],
]
function section(h) {
  let j = 1
  while (h > cranium[j][0] && j < cranium.length - 1) j++
  const a = cranium[j - 1],
    b = cranium[j],
    f = clamp((h - a[0]) / (b[0] - a[0]), 0, 1)
  return [a[1] + f * (b[1] - a[1]), a[2] + f * (b[2] - a[2]), a[3] + f * (b[3] - a[3])]
}
function gauss(x, y, cx, cy, w, h) {
  return Math.exp(-(((x - cx) / w) ** 2 + ((y - cy) / h) ** 2))
}
function surface(x, y) {
  const [r, d, z] = section(y),
    u = Math.abs(x),
    t = Math.max(0, 1 - (x / r) ** 2)
  const profile = d * t ** 0.32
  const nose = 39 * gauss(u, y, 0, 51, 14, 11) + 14 * gauss(u, y, 0, 35, 11, 28)
  const lips = 6 * gauss(u, y, 0, 83, 35, 14)
  const cheek = 6 * gauss(u, y, 64, 33, 34, 20) - 6 * gauss(u, y, 55, 0, 40, 22)
  return z + profile + (nose + lips + cheek) * t
}
function skin(k) {
  const ivory = new T.Color(pale),
    rose = new T.Color(blush),
    shadow = new T.Color(0xe6a369)
  let prev
  const rows = [
    ...new Set([...cranium.map((a) => a[0]), ...Array.from({ length: 55 }, (_, i) => i * 3 - 63)]),
  ].sort((a, b) => a - b)
  for (const y of rows) {
    const [r, d, z] = section(y),
      row = []
    for (let i = 0; i <= 104; i++) {
      const a = (i / 104 - 0.5) * TAU,
        x = r * sin(a),
        front = cos(a) > 0
      const b = front ? surface(x, y) : z + d * cos(a)
      const side = front ? Math.abs(x) / r : 1
      const color = ivory.clone().lerp(shadow, 0.6 * side ** 4)
      if (y > 47 && b < 96) color.lerp(new T.Color(0x782817), 0.45 * clamp((96 - b) / 55, 0, 1))
      if (front)
        color.lerp(
          rose,
          0.74 * gauss(Math.abs(x), y, 62, 35, 33, 22) +
            0.42 * gauss(x, y, 0, 49, 18, 16) +
            0.65 * gauss(Math.abs(x), y, 53, -16, 34, 14),
        )
      row.push(k.pt(F(x, y, b), color))
      if (prev && i) k.patch(prev[i - 1], row[i - 1], prev[i], row[i])
    }
    prev = row
  }
}
function faceDot(k, x, y, rx, ry, color, offset = 1.6, blink = false) {
  const pt = (a, b) => skinPoint(k, a, b, offset, color, blink)
  const center = pt(x, y)
  let prev
  for (let i = 0; i <= 18; i++) {
    const a = (i * TAU) / 18,
      p = pt(x + rx * cos(a), y + ry * sin(a))
    if (i) k.idx.push(center, p, prev)
    prev = p
  }
}
function eyelid(x) {
  return 9 - 6 * ((Math.abs(x) - 52) / 37) ** 2
}
function skinPoint(k, x, y, d, color, blink) {
  const p = F(x, y, surface(x, y) + d)
  const j = k.pt(p, color)
  // Two independent, local expression targets. Preserve the original relief
  // of the makeup above the moving cheek, even in profile.
  if (!blink && (y >= 65 || (color === dark && y < -9))) {
    const lip = y >= 65
    const u = Math.max(0, 1 - ((x + 3) / 39) ** 2)
    const nx = lip ? x * 0.808 : x
    const ny = lip ? 91 - 9 * u + 0.77 * (y - 72.5 - 14 * u) : y + (22 * (Math.abs(x) - 60)) / 50
    const q = F(nx, ny, surface(nx, ny) + d + (lip ? 1.5 : 0))
    k.features[j] = [q[0] - p[0], p[1] - q[1], q[2] - p[2], lip ? 1 : 0]
  }
  if (blink) {
    const h = eyelid(x) + y * 0.023,
      q = F(x, h, surface(x, h) + d)
    k.blinks[j] = [q[0] - p[0], p[1] - q[1], q[2] - p[2]]
  }
  return j
}
function strip(k, n, param, c, d, blink = false) {
  let a, b
  for (let i = 0; i <= n; i++) {
    const [x, y, w, z] = param(i / n)
    const u = skinPoint(k, x, y, d, c, blink),
      l = skinPoint(k, w, z, d, c, blink)
    if (i) k.patch(a, b, u, l)
    a = u
    b = l
  }
}
function eye(k, s) {
  const arc = (f) => Math.sin(PI * f) ** 0.8
  const top = (f) => 12 - 23 * f - 15 * arc(f),
    base = (f) => 15 - 22 * f + 17 * arc(f)
  const x = (f) => s * (16 + 73 * f)
  strip(k, 28, (f) => [x(f), top(f), x(f), base(f)], 0xfff8dd, 2, true)
  const iris = (rx, ry, fill, d) => {
    strip(
      k,
      24,
      (t) => {
        const a = PI * t,
          u = 52 + rx * cos(a),
          f = (u - 16) / 73
        return [u * s, Math.max(top(f), -4 - ry * sin(a)), u * s, Math.min(base(f), -4 + ry * sin(a))]
      },
      fill,
      d,
      true,
    )
  }
  iris(16, 18, dark, 3.35)
  iris(14, 16.6, 0x438773, 4.89)
  iris(8.2, 12.5, 0x092524, 6.53)
  faceDot(k, s * 52 - 3, -6, 3.5, 4.2, 0xfff8db, 8.15, true)
  faceDot(k, s * 47 + 7, 3, 1.71, 1.9, 0xf9e9b4, 6.6, true)
  strip(k, 30, (f) => [x(f), base(f), x(f), base(f) + 0.6 + 2.7 * f], dark, 6, true)
  strip(k, 30, (f) => [x(f), top(f) + 1.8, x(f), top(f) - 2 - 8 * f ** 0.72], dark, 7, true)
  for (let i = 0; i < 4; i++) {
    const f = 0.7 + i * 0.083
    strip(
      k,
      8,
      (t) => [
        x(f) + s * t * (12 + i),
        top(f) - 4 - t * (19 - i * 2),
        x(f) + s * (12 + t * i),
        top(f) + 2 - t * (25 - i * 2),
      ],
      dark,
      7.5,
      true,
    )
  }
  strip(k, 18, (f) => [x(f), top(f) - 12, x(f), top(f) - 10], 0x9e4220, 2.2)
  strip(
    k,
    24,
    (f) => {
      const a = s * (13 + 80 * f),
        h = -14 - 25 * sin(f * 2.27) - 12 * f
      return [a, h, a, h - (1 - f) * 9 - 2 * sin(f * PI)]
    },
    dark,
    2.5,
  )
  for (let j = 0; j < 21; j++) {
    const u = 15 + 70 * ((j * 0.6180339887) % 1),
      y = 26 + 18 * ((j * 0.8397 + s * 0.09 + 1) % 1) + 4 * sin(j)
    const r = 1.37 + 0.85 * cos(j * 4.2)
    faceDot(k, s * u, y, r, 0.84 * r, 0x9e421f, 1.25)
  }
}
function mouth(k) {
  for (const s of [-1, 1]) {
    strip(
      k,
      9,
      (t) => [s * (5 + 11 * t), 56 + sin(t * PI) * 2, s * (5 + 11 * t), 56 - sin(t * PI) * 1.9],
      brown,
      2,
    )
  }
  const p = (t) => -42 + 78 * t
  const h = (t) => 71 + 14 * sin(t * PI) + 3 * t
  strip(
    k,
    24,
    (t) => [
      p(t),
      h(t) - Math.sin(PI * t) ** 1.6 * (9 - 4 * Math.exp(-((t - 0.55) ** 2) / 0.009)),
      p(t),
      h(t) + 2,
    ],
    0xbf170d,
    2.8,
  )
  strip(k, 24, (t) => [p(t), h(t), p(t), h(t) + 4 * sin(t * PI)], dark, 3.1)
  strip(k, 24, (t) => [p(t), h(t) + 3.6 * sin(PI * t), p(t), h(t) + 12 * sin(PI * t) ** 2], 0xd72914, 2.9)
  strip(
    k,
    12,
    (t) => [
      -22 + t * 37,
      83 + 4 * sin(PI * t * 0.66) + t * 2,
      -22 + t * 37,
      83 + 6 * sin(PI * t * 0.66) + t * 2,
    ],
    0xffeed3,
    4,
  )
  faceDot(k, -3, 94, 4, 0.91, 0xffb873, 4)
}
export function visage(k) {
  k.blinks = {}
  k.features = {}
  skin(k)
  for (const s of [-1, 1]) {
    eye(k, s)
    k.tube(
      [F(104 * s, 0, 14), F(118 * s, 16, 22), F(124 * s, 33, 21), F(118 * s, 48, 26), F(108 * s, 53, 27)],
      [5, 19, 19, 12, 4],
      pale,
      12,
    )
    k.tube(
      [F(116 * s, 25, 40), F(122 * s, 20, 40), F(129 * s, 28, 39), F(120 * s, 40, 39)],
      [1, 2.9, 3, 1],
      brown,
      8,
    )
    k.tube([F(122 * s, 43, 37), F(122 * s, 52, 38), F(122 * s, 63, 37)], [2.6, 6, 1], 0xf7bc52, 8)
  }
  mouth(k)
}

// A lock has a swept cross-section and a narrow ridge catching the light.
function lock(k, points, radius, seed = 0) {
  const curve = new T.CatmullRomCurve3(points.map((p) => v(...p)))
  const n = points.length * 3,
    seg = 9
  const frames = curve.computeFrenetFrames(n, false)
  const red = [0x8f150c, 0xbd1b0d, 0xe22d14, 0xb5170a][seed % 4]
  const grooves = [[], []]
  let prev
  for (let j = 0; j <= n; j++) {
    const u = j / n,
      origin = curve.getPointAt(u),
      size = radius * (1 - u ** 1.6) + 0.46
    const ring = []
    for (let i = 0; i <= seg; i++) {
      const a = (TAU * i) / seg + u * 3
      const p = origin
        .clone()
        .addScaledVector(frames.normals[j], size * cos(a))
        .addScaledVector(frames.binormals[j], size * 0.72 * sin(a))
      if (i === 0 || i === 5) grooves[i === 0 ? 0 : 1].push(p.toArray())
      ring.push(k.pt(p.toArray(), [red, 0x520f0a, dark, red, red, 0xf83b14, red, 0x62100b, red, red][i]))
      if (prev && i) k.patch(prev[i - 1], ring[i - 1], prev[i], ring[i])
    }
    prev = ring
  }
  if (seed !== 0 || points.length < 12)
    for (const line of grooves)
      k.tube(
        line,
        line.map((_, i) => 1.45 * (1 - i / n) + 0.12),
        dark,
        4,
      )
}
export function hair(k) {
  k.loft(
    [
      [154, 356, 422, -20, 35],
      [208, 254, 496, -20, 135],
      [266, 244, 490, -21, 133],
      [317, 252, 438, -41, 119],
      [365, 272, 414, -66, 94],
      [419, 316, 406, -74, 64],
      [441, 366, 399, -67, 22],
    ],
    0x6c1009,
    0x490e0a,
    24,
  )
  for (let j = 0; j < 15; j++) {
    const a = -2.7 + j * 0.345
    const points = []
    for (let i = 0; i <= 13; i++) {
      const u = i / 13,
        r = 125 + 29 * sin(PI * u) - 29 * u * u,
        phase = 12 * u + j
      points.push([
        384 + sin(a) * r - 37 * u + 19 * sin(phase),
        198 + u * (213 + 23 * sin(j * 2.7)),
        -19 - cos(a) * r + 19 * cos(phase),
      ])
    }
    if (j > 0) lock(k, points, 38 - (j % 3), j)
  }
  for (let i = 0; i < 5; i++) {
    const x = 432 + 16 * i,
      z = -73 - 22 * i
    lock(
      k,
      [
        [x, 222, z],
        [x + 29, 264, z - 24],
        [x + 7, 297, z - 10],
        [x + 39, 341, z + 8],
        [x + 12, 374, z - 15],
        [x + 25, 420 - 7 * i, z + 6],
        [x + 1, 436 - 9 * i, z - 19],
      ],
      34 - 2 * i,
      i,
    )
  }
  const tendrils = [
    [
      [360, 256],
      [276, 290],
      [263, 330],
      [176, 276],
      [119, 339],
      [76, 295],
      [33, 333],
      [57, 353],
      [65, 333],
      [54, 337],
    ],
    [
      [374, 260],
      [284, 323],
      [251, 364],
      [199, 333],
      [173, 371],
      [151, 394],
      [94, 363],
      [57, 428],
      [7, 402],
      [-18, 421],
    ],
    [
      [340, 316],
      [269, 325],
      [228, 375],
      [253, 416],
      [194, 426],
      [159, 452],
      [106, 485],
      [126, 534],
      [154, 519],
      [140, 504],
    ],
    [
      [334, 316],
      [312, 396],
      [277, 378],
      [259, 427],
      [223, 448],
      [211, 500],
      [186, 493],
      [191, 478],
    ],
    [
      [326, 335],
      [307, 409],
      [284, 416],
      [253, 463],
      [233, 456],
      [207, 473],
    ],
    [
      [478, 217],
      [518, 241],
      [585, 323],
      [568, 363],
      [600, 399],
      [579, 436],
      [608, 425],
    ],
    [
      [495, 249],
      [542, 279],
      [551, 348],
      [537, 410],
      [553, 439],
      [534, 463],
      [565, 488],
      [538, 499],
      [529, 481],
      [543, 477],
    ],
  ]
  for (const [i, points] of tendrils.entries()) {
    lock(
      k,
      points.map(([x, y], j) => [
        x,
        y,
        i > 4 ? -10 - 42 * (i - 5) + 24 * cos(j) : 57 - i * 35 + 35 * sin(j * 1.93 + i),
      ]),
      24 - (i % 3),
      i + 1,
    )
  }
  lock(
    k,
    [
      [323, 200, 94],
      [366, 254, 124],
      [324, 302, 109],
      [304, 356, 102],
      [344, 389, 89],
      [300, 419, 84],
      [317, 437, 85],
    ],
    34,
  )
  lock(
    k,
    [
      [339, 215, 126],
      [421, 246, 148],
      [442, 219, 130],
      [477, 223, 114],
      [511, 283, 76],
      [514, 309, 63],
    ],
    22,
    2,
  )
  lock(
    k,
    [
      [438, 196, 97],
      [480, 233, 118],
      [518, 224, 114],
      [530, 291, 71],
      [517, 314, 63],
    ],
    20,
    1,
  )
  lock(
    k,
    [
      [400, 203, 127],
      [373, 253, 139],
      [414, 306, 157],
      [375, 339, 149],
      [398, 362, 152],
      [358, 388, 143],
      [382, 410, 132],
      [373, 432, 123],
      [359, 424, 117],
    ],
    19,
    2,
  )
  lock(
    k,
    [
      [462, 208, 112],
      [434, 237, 129],
      [458, 274, 114],
      [472, 261, 101],
    ],
    18,
    1,
  )
}
