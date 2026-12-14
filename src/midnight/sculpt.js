import { T, PI, TAU, Kit, group, v, rng, flat, line, canvasTex } from '../atelier.js'
import { roman } from './dials.js'
export const I = 0x171314,
  P = 0xffedc9,
  R = 0xe5230d,
  G = 0xe6ae51,
  J = 0x185854,
  D = 0x751b15
export const xy = [PI / 2, 0, 0],
  xz = [0, PI / 2, 0]
const basic = new Map()
export function ink(c) {
  if (!basic.has(c)) basic.set(c, new T.MeshBasicMaterial({ color: c, side: T.DoubleSide }))
  return basic.get(c)
}
function solid(p, c, points, d = 0.07, z = 0) {
  const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
  let m = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }), ink(c))
  p.add(m)
  m.position.z = z
  return m
}
export function star(k, x, y, z, r, c = G, n = 8) {
  const pts = []
  const at = (i, l) => [x + Math.sin((i * TAU) / n) * l, y + Math.cos((i * TAU) / n) * l, z]
  for (let i = 0; i < n; i++)
    pts.push(
      at(i, i % 2 ? r * 0.63 : r),
      at(i + 0.5, r * 0.18),
      at(i - 0.5, r * 0.18),
      [x, y, z],
      at(i + 0.5, r * 0.18),
      at(i - 0.5, r * 0.18),
    )
  k.triangles(c, pts, flat)
}
export function disc(p, r, paint) {
  const tex = canvasTex(1024, 1024, (c) => {
    c.translate(512, 512)
    c.scale(5, 5)
    paint(c)
  })
  const m = new T.Mesh(
    new T.CircleGeometry(r, 128),
    new T.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.21, side: T.DoubleSide }),
  )
  p.add(m)
  return m
}
export function dial(c, n = 13) {
  const circle = (r, w, col) => {
    c.strokeStyle = col
    c.lineWidth = w
    c.beginPath()
    c.arc(0, 0, r, 0, TAU)
    c.stroke()
  }
  c.fillStyle = '#171211'
  c.beginPath()
  c.arc(0, 0, 99, 0, TAU)
  c.fill()
  circle(97, 0.6, '#ffd176')
  circle(87, 15, '#fff1d0')
  circle(92, 0.4, '#181210')
  circle(76, 1, '#eeb254')
  circle(73, 0.35, '#ffe7a6')
  circle(52, 0.35, '#ffe7a6')
  c.fillStyle = '#1a120f'
  c.font = 'bold 9px Georgia'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  for (let i = 0; i < n; i++) {
    c.fillText(roman[(i + n - 1) % n], 0, -85.3)
    c.rotate(TAU / n)
  }
  c.fillStyle = '#daa459'
  for (let j = 0; j < n * 6; j++) {
    c.fillRect(-0.49, -75, 1, j % 6 ? 3 : 12)
    if (j % 3 === 0) {
      c.beginPath()
      c.moveTo(-2, -53)
      c.lineTo(0, -68)
      c.lineTo(2, -53)
      c.lineTo(0, -41)
      c.fill()
    }
    c.rotate(TAU / (n * 6))
  }
}
function gear(k, r, y, n, c = I) {
  k.cyl(c, 0, y, 0, r, 0.14, 1, 64)
  for (let i = 0; i < n; i++)
    k.at(0, y, 0, (i * TAU) / n, () => {
      k.box(c, 0, 0, r, (r * 2.7) / n, 0.15, (r * 4.4) / n)
    })
}
export function plinth(p, hub = false) {
  const k = new Kit(),
    r = hub ? 3.17 : 2.23
  k.cyl(I, 0, -0.26, 0, r, 0.43, 1, 64)
  k.cyl(G, 0, -0.16, 0, r + 0.022, 0.052, 1, 64)
  k.cyl(P, 0, -0.026, 0, r - 0.07, 0.056, 1, 64, 0, flat)
  k.ring(I, 0, 0.009, 0, r - 0.22, 0.025, xy)
  k.ring(G, 0, 0.019, 0, r - 0.31, 0.026, xy)
  gear(k, r * 0.975, -0.47, hub ? 42 : 30)
  for (let i = 0; i < 24; i++)
    k.at(0, 0, 0, (i * TAU) / 24, () => {
      k.box(i % 3 ? I : R, 0, 0.029, r - 0.43, i % 3 ? 0.018 : 0.064, 0.018, i % 3 ? 0.16 : 0.34)
      k.ball(G, 0, -0.32, r, 0.069)
      if (i % 3 === 0) {
        k.rod(I, [0, -0.49, r * 0.79], [0, -1.45, r * 0.2], 0.04)
        k.cyl(I, 0, -0.98, r * 0.77, 0.024, 1.04)
        k.rock(i % 2 ? G : R, 0, -1.56, r * 0.77, 0.154, 0.54, 0.154)
      }
    })
  k.cyl(J, 0, -0.83, 0, r * 0.39, 0.69, 2.22, 16)
  k.cyl(G, 0, -1.13, 0, r * 0.49, 0.11, 1, 24)
  k.cyl(I, 0, -1.56, 0, 0.115, 0.91, r * 3.89, 12)
  k.ball(G, 0, -1.94, 0, 0.33)
  k.rock(I, 0, -2.19, 0, 0.26, 0.65, 0.26)
  k.finish(p, false)
}
export function moth(p) {
  const wings = []
  for (let sign of [-1, 1]) {
    const g = group(p)
    g.scale.x = sign
    const k = new Kit()
    solid(
      g,
      I,
      [
        [0, 0],
        [0.31, 0.94],
        [1.43, 1.82],
        [2.29, 2.14],
        [2.11, 0.83],
        [1.64, 0.15],
        [1.19, -0.02],
        [1.69, -0.68],
        [1.23, -1.14],
        [1.04, -1.84],
        [0.82, -1.21],
        [0.37, -0.96],
      ],
      0.086,
    )
    const panels = [
      [
        [0.09, 0.15],
        [0.42, 0.94],
        [1.61, 1.83],
        [0.84, 0.89],
      ],
      [
        [0.16, 0.18],
        [1.98, 1.92],
        [1.61, 0.92],
      ],
      [
        [0.24, 0.15],
        [1.68, 0.87],
        [1.55, 0.46],
        [0.97, 0.16],
      ],
      [
        [0.21, 0.01],
        [1.44, -0.48],
        [1.1, -0.8],
      ],
      [
        [0.16, -0.08],
        [1.04, -0.88],
        [0.79, -1.06],
        [0.4, -0.84],
      ],
      [
        [0.31, 0.06],
        [1.04, 0.08],
        [1.28, -0.32],
      ],
    ]
    for (const a of panels) solid(g, R, a, 0.118, -0.014)
    for (let i = 0; i < 7; i++)
      k.ball(i % 2 ? P : G, 1.54 + 0.42 * Math.sin(i * 0.436), 0.27 + i * 0.199, 0.108, i % 2 ? 0.122 : 0.086)
    for (let i = 0; i < 4; i++)
      k.rock(G, 0.53 + i * 0.207, -1.07 + i * 0.107, 0.131, 0.094, 0.151, 0.061, 0.2)
    star(k, 1.01, 0.76, 0.127, 0.26, P, 4)
    k.finish(g, false)
    const z = 0.095
    line(
      p,
      [
        [0, 0.49, z],
        [0.26 * sign, 1.03, z],
        [0.62 * sign, 1.26, z],
      ],
      I,
      0.025,
    )
    wings.push([g, sign])
  }
  const k = new Kit()
  k.ball(I, 0, -0.09, 0.06, 0.22, 1.61, 0.24)
  k.ball(G, 0, 0.51, 0.08, 0.267)
  k.ring(G, 0, -0.04, 0.19, 0.14, 0.032)
  k.finish(p, false)
  return (time) => {
    for (const [m, s] of wings)
      m.rotation.y = s * (0.29 + 0.35 * Math.sin(time * 1.85) + 0.12 * Math.sin(time * 3.7))
  }
}
export function core(root, animate) {
  plinth(root, true)
  const k = new Kit(),
    plate = group(root, 0, 4.08, 1.02)
  plate.rotation.x = -0.03
  plate.scale.setScalar(0.801)
  const face = disc(plate, 2.46, dial)
  k.ring(I, 0, 0, 0, 2.64, 0.046)
  k.ring(G, 0, 0, 0, 2.76, 0.029)
  k.ring(I, 0, 0, 0, 3.43, 0.035, [0.3, -0.52, 0.18])
  k.rod(I, [-3.04, -1.38, 0], [3.04, 1.38, 0], 0.061)
  for (const s of [-1, 1]) {
    k.ball(I, s * 3.04, s * 1.38, 0, 0.24)
    k.cyl(I, s * 1.91, -1.93, 0.13, 0.12, 1.51, 0.09)
  }
  k.ring(I, 0, 2.96, 0, 0.34, 0.066)
  star(k, 0, 3.46, 0, 0.53, I)
  k.finish(plate, false)
  const fly = group(plate, 0, 0.025, 0.45)
  fly.scale.setScalar(0.761)
  const flap = moth(fly)
  animate.push((time, t) => {
    face.rotation.z = -time * 0.031
    flap(time)
    fly.position.y = 0.04 + Math.sin(time * 1.38) * 0.081
    fly.scale.setScalar(0.73 + 0.007 * Math.min(18, t.serial))
  })
  const hand = new Kit()
  hand.rod(R, [0, -0.9, 0], [0, 3.3, 0], 0.04)
  hand.rock(I, 0, 3.17, 0, 0.19, 0.63, 0.2)
  const ptr = hand.finish(plate, false)
  ptr.position.z = 0.137
  animate.push((time, t) => (ptr.rotation.z = (-TAU * (t.tick % 12)) / 12))
}
function telescope(p, k, moves) {
  for (let j = 0; j < 3; j++) k.at(0, 0, 0, (j * TAU) / 3, () => k.rod(I, [0, 0, 0.99], [0, 1.84, 0], 0.08))
  k.ball(G, 0, 1.63, 0, 0.47)
  const q = new Kit()
  q.cyl(I, 0, 0.16, 0, 0.19, 3.42, 2, 18)
  for (let i = 0; i < 5; i++) q.cyl(i % 2 ? G : R, 0, -1.38 + i * 0.72, 0, 0.24 + i * 0.04, 0.124, 1, 18)
  q.cyl(I, 0, 1.85, 0, 0.46, 0.31, 1.21)
  q.cyl(G, 0, 2.02, 0, 0.56, 0.07, 1, 24)
  q.cyl(J, 0, 2.076, 0, 0.47, 0.06, 1, 24)
  const tube = q.finish(p, false)
  tube.position.y = 1.77
  k.ring(I, 0, 2.26, -0.54, 1.79, 0.038, [0, 0.45, 0])
  k.ring(G, 0, 2.26, -0.55, 2.06, 0.029, [0, 0.45, -0.12])
  for (const [x, y, r] of [
    [-1.26, 3.32, 0.41],
    [0.24, 4.12, 0.54],
    [1.64, 2.59, 0.25],
    [-0.55, 2.81, 0.22],
  ])
    star(k, x, y, -0.15, r, x > 0 ? R : I)
  moves.push((t) => tube.rotation.set(0.39, 0, -0.91 + 0.17 * Math.sin(t * 0.86)))
}
function flight(p, k, moves) {
  const g = group(p, 0, 1.66, 0)
  for (let s of [-1, 1]) {
    const w = group(g)
    w.scale.x = s
    for (let j = 0; j < 6; j++) {
      const x = 2.63 - j * 0.21,
        y = 2.37 - j * 0.55,
        b = -j * 0.131
      solid(
        w,
        j % 2 ? J : I,
        [
          [0.12, b],
          [0.74, b + 0.64],
          [1.59 - j * 0.11, y - 0.04],
          [x, y + 0.15],
          [x - 0.55, y - 0.57],
          [0.46, b - 0.23],
        ],
        0.12,
        j * 0.037,
      )
      solid(
        w,
        j < 2 ? R : P,
        [
          [0.52, b + 0.071],
          [x - 0.14, y + 0.061],
          [x - 0.6, y - 0.26],
        ],
        0.04,
        j * 0.037 + 0.131,
      )
    }
    moves.push((t) => {
      w.rotation.z = s * 0.115 * Math.sin(1.65 * t)
      w.rotation.y = s * 0.25
    })
  }
  k.rod(I, [0, 0.02, 0.26], [0, 3.48, 0.26], 0.095)
  k.ring(I, 0, 3.22, 0.27, 0.54, 0.115)
  k.ring(G, 0, 3.22, 0.37, 0.49, 0.036)
  k.box(G, 0.21, 0.58, 0.31, 0.39, 0.17, 0.24)
  k.box(G, 0.17, 0.89, 0.31, 0.31, 0.17, 0.28)
  star(k, 0, 3.23, 0.39, 0.38, R)
}
function harp(p, k, moves) {
  for (let i = 0; i < 9; i++) {
    let f = i / 8,
      y = 2.78 - 0.41 * Math.sin(f * PI) + 0.98 * f * f
    k.rod(
      i % 3 ? I : R,
      [-1.3 + 2.67 * f, 0.37 + f * 0.11, 0],
      [-1.17 + 2.32 * f, y, 0],
      i % 3 ? 0.025 : 0.046,
    )
    k.ball(G, -1.17 + 2.32 * f, y, 0, 0.17)
  }
  line(
    p,
    [
      [-1.46, 0.2, 0],
      [-1.51, 2.81, 0],
      [-1.76, 3.21, 0],
      [-1.17, 2.84, 0],
      [0.2, 2.61, 0],
      [1.31, 3.85, 0],
      [1.63, 3.41, 0],
      [1.51, 0.36, 0],
      [-1.47, 0.21, 0],
    ],
    I,
    0.156,
  )
  k.rod(I, [-1.51, 0.29, 0], [1.51, 0.38, 0], 0.206)
  for (let i = 0; i < 3; i++) {
    const x = i * 0.71 - 1.09,
      y = 3.23 + 0.47 * Math.sin(i * 1.4)
    k.ball(R, x, y, 0.17, 0.32, 0.23, 0.19, [0, 0, 0.43])
    k.rod(I, [x + 0.124, y, 0.17], [x + 0.124, y + 0.61, 0.17], 0.036)
    k.rod(I, [x + 0.124, y + 0.61, 0.17], [x + 0.363, y + 0.483, 0.17], 0.05)
  }
}
function moon(p, k, moves) {
  const pts = []
  for (let i = 0; i <= 45; i++) {
    const a = 1.03 + (i / 45) * (TAU - 2.06)
    pts.push([1.93 * Math.cos(a), 2.02 + 1.93 * Math.sin(a)])
  }
  for (let i = 0; i <= 42; i++) {
    const a = -1.37 - (i / 42) * (TAU - 2.74)
    pts.push([0.66 + 1.686 * Math.cos(a), 2.02 + 1.686 * Math.sin(a)])
  }
  solid(p, I, pts, 0.29, -0.14)
  for (let i = 0; i < 23; i++) {
    const a = 1.41 + i * 0.161
    k.ball(G, 1.789 * Math.cos(a), 2.02 + 1.789 * Math.sin(a), 0.16, i % 3 ? 0.06 : 0.13)
  }
  k.cyl(J, 0, 0.06, 0, 1.63, 0.066, 1, 44)
  k.rod(I, [0.91, 3.63, 0.13], [0.91, 2.31, 0.13], 0.021)
  star(k, 0.91, 2.21, 0.12, 0.61, R)
  k.rod(I, [-0.43, 3.21, 0], [-0.43, 1.21, 0], 0.022)
  k.rod(I, [0.51, 3.5, 0], [0.51, 1.21, 0], 0.022)
  k.box(R, 0.04, 1.21, 0, 1.15, 0.134, 0.53)
  star(k, -1.39, 2.49, 0.22, 0.35, G)
}
function tree(p, k, moves) {
  let r = rng(987)
  function branch(a, l, tilt, turn, level) {
    const b = [
      a[0] + l * Math.cos(turn) * Math.sin(tilt),
      a[1] + l * Math.cos(tilt),
      a[2] + l * Math.sin(turn) * Math.sin(tilt),
    ]
    k.rod(I, a, b, 0.024 + 0.014 * level ** 1.65)
    if (level > 0) {
      for (let j of [-1, 1])
        branch(b, l * r(0.62, 0.84), tilt * 0.68 + j * r(0.31, 1.24), turn + r(-1.2, 1.2), level - 1)
    } else {
      for (let i = 0; i < 4; i++)
        k.rock(
          i % 3 ? R : D,
          b[0] + r(-0.36, 0.36),
          b[1] + r(-0.18, 0.16),
          b[2] + r(-0.29, 0.29),
          r(0.24, 0.57),
          r(0.36, 0.78),
          0.37,
          [0.25, r(-1, 1), r(-1.5, 1.5)],
        )
    }
  }
  branch([0, 0, 0], 1.34, -0.06, 0.1, 5)
  for (const x of [-0.96, 0.78]) {
    k.rod(G, [x, 2.67, 0.68], [x, 1.49, 0.68], 0.022)
    const m = disc(p, 0.321, (c) => dial(c, 12))
    m.position.set(x, 1.33, 0.68)
  }
}
function theatre(p, k, moves) {
  k.cyl(I, 0, 0.21, 0, 1.82, 0.41, 1, 32)
  k.cyl(R, 0, 0.42, 0, 1.72, 0.06, 1, 32)
  k.box(I, 0, 1.91, -0.84, 3.49, 3.03, 0.18)
  for (let i = -2; i <= 2; i++) star(k, i * 0.59, 2.39 + 0.33 * Math.cos(i * 2), -0.68, 0.18, G)
  for (const s of [-1, 1]) {
    k.cyl(G, s * 1.66, 1.95, -0.21, 0.13, 3.32)
    k.ball(I, s * 1.66, 3.65, -0.21, 0.3)
    for (let j = 0; j < 4; j++) {
      const x = 1.23 + j * 0.13,
        c = j % 2 ? D : R
      k.rod(c, [s * (x - j * 0.39), 3.38, -0.33], [s * (1.14 + j * 0.1), 1.49, 0], 0.21)
      k.rod(c, [s * (1.14 + j * 0.1), 1.49, 0], [s * x, 0.58, 0.16], 0.19)
    }
    k.ball(G, s * 1.29, 1.49, 0.05, 0.59, 0.19, 0.58)
    k.ball(R, s * 0.65, 3.21, -0.23, 1.9, 0.72, 0.53, [0, 0, s * 0.23])
  }
  k.box(I, 0, 3.52, -0.34, 3.8, 0.2, 0.49)
  star(k, 0, 3.75, 0, 0.61, R)
  k.triangles(
    P,
    [
      [0, 1.24, 0.34],
      [-1.15, 2.12, 0.18],
      [-0.29, 1.26, 0.8],
      [0, 1.24, 0.34],
      [0.93, 2.25, 0.49],
      [0.34, 1.25, 0.87],
      [-0.66, 1.55, 0.63],
      [0.82, 1.67, 0.69],
      [0, 1.03, 0.87],
    ],
    flat,
  )
}
export function monument(i, p, m, size = 1) {
  plinth(p)
  if (size !== 1) {
    p = group(p)
    p.scale.setScalar(size)
  }
  const k = new Kit()
  ;[telescope, flight, harp, moon, tree, theatre][i](p, k, m)
  k.finish(p, false)
}
