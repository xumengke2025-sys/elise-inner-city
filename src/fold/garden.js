import { T, PI, TAU, v, rng, group } from '../atelier.js'
import {
  Paper,
  part,
  copies,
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
import { phase, unit } from './feelings.js'

// The central ridge and two opposite valleys give each leaf four distinct faces.
function petal(col, accent, fine = false) {
  const k = new Paper()
  const O = [0, 0, 0],
    C = [0, 0.139, 0.48],
    D = [0, 0.084, 0.731],
    T = [0, 0.24, 1]
  for (const s of [-1, 1]) {
    const A = [s * 0.201, 0.061, 0.431],
      B = [s * 0.212, 0.147, 0.748],
      E = [s * 0.141, 0.219, 0.92]
    const M = [s * 0.075, -0.016, 0.57]
    k.triangles(col, [O, A, M, O, M, C, C, M, D, D, M, B, D, B, E])
    k.triangles(accent, [M, A, B, D, T, E, T, D, [0, 0.151, 0.796]])
    if (!fine) {
      k.rod(leaf, A, B, 0.0038, 4)
      k.rod(leaf, B, E, 0.0038, 4)
      k.rod(leaf, E, T, 0.0038, 4)
      k.triangles(peach, [O, [s * 0.05, 0.025, 0.231], [s * 0.025, 0.075, 0.329]])
    }
  }
  if (!fine) {
    k.rod(leaf, O, C, 0.0039, 4)
    k.rod(leaf, C, D, 0.0039, 4)
    k.rod(leaf, D, T, 0.0039, 4)
  }
  return k.geo()
}
function shard(a, b) {
  const k = new Paper()
  const x = [-0.101, 0.275, 0.034],
    y = [0.108, 0.22, -0.06],
    z = [0.012, 0.401, 0.096],
    top = [0.047, 1, 0.022],
    base = [0, 0, 0]
  k.triangles(a, [x, z, top, x, z, base])
  k.triangles(b, [z, y, top, z, y, base])
  k.triangles(a, [x, y, top, x, y, base])
  k.rod(a === black ? blue : shine, z, top, 0.0031, 3)
  return k.geo()
}
function flower(c) {
  const k = new Paper()
  for (let i = 0; i < 7; i++)
    k.at(0, 0, 0, [0, (i * TAU) / 7, 0], () => {
      const A = [0, 0, 0],
        B = [0, 0.047, 0.56],
        C = [0.274, 0.161, 0.613],
        D = [0, 0.373, 0.983],
        E = [-0.274, 0.161, 0.613]
      k.triangles(c, [A, C, B, B, C, D, A, E, B, B, E, D])
      k.triangles(c === ivory ? peach : gold, [A, [0.13, 0.086, 0.221], [0, 0.302, 0.514]])
    })
  k.rock(gold, 0, 0.18, 0, 0.503, 0.382, 0.504)
  k.rock(shine, 0, 0.282, 0, 0.217, 0.16, 0.219)
  return k.geo()
}
export function garden(root, town) {
  const r = rng(47698)
  const fan = group(root)
  const faces = [
    [red, wine],
    [rose, red],
    [peach, rose],
    [white, peach],
  ].map((pair) => petal(...pair))
  const petals = []
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 16; i++) {
      const theta = (TAU * (i + 0.5 * (j % 2))) / 16
      const pivot = group(fan)
      pivot.rotation.y = theta
      const sheet = part(pivot, faces[j + (i % 2)], false)
      petals.push({ sheet, j, i, theta, d: r(-0.08, 0.08) })
    }
  const bouquets = [0xe12d41, 0xff8b58, ivory].map((c) => copies(root, flower(c), 108))
  const air = [rose, ivory, red].map((c) => copies(root, petal(c, peach, true), 72))
  const seeds = Array.from({ length: 216 }, () => [r(0, TAU), r(0.001, 1), r(0.5, 1.18), r(-1, 1)])
  const fiery = [copies(root, shard(0xf33722, wine), 84, true), copies(root, shard(wine, 0xff9031), 84, true)]
  const thorn = copies(root, shard(black, 0x3a304f), 50, true)
  const sparks = [copies(root, shard(0xf33918, 0xf79538), 104), copies(root, shard(wine, black), 104)]
  const thick = Array.from({ length: 168 }, (_, i) => [
    (i * TAU) / 168 + r(-0.032, 0.032),
    r(9.4, 13.14),
    r(0.28, 1),
    r(-0.4, 0.42),
  ])
  return (t, w, V) => {
    const b = w.bloom
    fan.visible = b > 0.002
    if (fan.visible)
      for (const { sheet, i, j, theta, d } of petals) {
        const h = phase(b, 0.043 + 0.071 * j + 0.15 * (0.5 + 0.5 * Math.cos(theta)), 0.83 + j * 0.08)
        const f = 0.5 + 0.5 * Math.sin(t * 1.76 + theta)
        const L = h * (10.68 - 1.039 * j + d * 4)
        sheet.visible = h > 0.002
        sheet.position.set(0, -2.736 + 0.309 * j, 6.98 + j * 1.04)
        sheet.scale.set(L * (1.28 + j * 0.21), L, L)
        sheet.rotation.x =
          1.11 * (1 - h) +
          0.22 -
          0.224 * j -
          0.077 * f -
          0.174 * (1 - Math.cos(theta)) * (j * 0.5) +
          0.314 * Math.max(0, Math.cos(theta)) * (j * 0.5)
        sheet.rotation.z = d + 0.074 * Math.cos(t * 1.324 + i)
      }
    const flowerPower = b + 0.37 * w.love
    for (let k = 0; k < 3; k++) {
      let n = 0,
        m = 0
      const petals = air[k],
        fl = bouquets[k]
      if (flowerPower > 0.001)
        for (let i = 0; i < 72; i++) {
          const [a, dt, sz, x] = seeds[i * 3 + k]
          const L = phase(flowerPower, 0.44 * dt, 0.64 + 0.36 * dt)
          if (L <= 0.001) continue
          const radial = a + 0.033 * t
          const radius = i < 35 ? 13.05 + 1.48 * x : 4.12 + 0.591 * x
          const size = (i < 35 ? 1.064 : 0.67) * sz * L
          fl.set(
            m++,
            radius * Math.sin(radial),
            i < 35 ? -0.47 - 1.24 * Math.cos(radial) + 0.414 * dt : 0.851,
            radius * Math.cos(radial),
            0.62 * Math.cos(radial) + 0.372,
            0.12 * t + a,
            -0.661 * Math.sin(radial),
            size,
          )
          const f = (dt + t * 0.079 * sz) % 1
          const angle = a + t * 0.133 + Math.sin(f * PI) * 0.247
          const R = 7 + 7 * sz + 3.8 * f
          const H = -2.045 + 15 * f - 2.35 * Math.cos(angle) + Math.cos(t * 0.75 + i) * 0.483
          const scale = sz * L * Math.sin(f * PI) * 0.585
          petals.set(
            n++,
            R * Math.sin(angle),
            H,
            R * Math.cos(angle),
            t * 1.5 + a,
            angle + t * 0.97,
            f * 7 + dt,
            scale * 1.26,
            scale,
            scale,
          )
        }
      if (b > 0.11) {
        const p = v()
        for (let j = k; j < town.buildings.length; j += 3) {
          const { obj, seed, mark } = town.buildings[j]
          if (mark || (seed < 0.189 && j !== 11)) continue
          const scale =
            j === 11
              ? phase(b, 0.26, 0.819) * 0.941
              : phase(b, 0.293 + seed * 0.318, 0.808 + seed * 0.192) * (0.39 + 0.24 * seed)
          if (scale < 0.001 && V.track !== 'flower') continue
          obj.localToWorld(p.set(0, obj.geometry.userData.ridge + 0.016, 0))
          if (V.track === 'flower' && V.id === j) town.marks.flower = [p.x, p.y + 0.311, p.z]
          fl.set(
            m++,
            p.x,
            p.y + (j === 11 ? 0.122 : 0),
            p.z,
            j === 11 ? 0.693 : 0.3 + 0.2 * Math.cos(t + seed * 7),
            j === 11 ? -0.316 : 0.14 * t + seed * 7,
            -0.291 * Math.sin(t + seed * 9),
            scale,
          )
        }
      }
      fl.commit(m)
      petals.commit(n)
    }
    for (let k = 0; k < 2; k++) {
      let n = 0,
        m = 0
      if (w.rage > 0.001)
        for (let j = 0; j < 84; j++) {
          const [a, R, h, s] = thick[2 * j + k],
            flare = phase(w.rage, 0.515 * h, 0.65 + 0.31 * h)
          if (flare < 0.001) continue
          const end = 1 - 0.46 * Math.max(0, Math.cos(a))
          const height = flare * (2.57 + 9.64 * h * h + 0.52 * Math.cos(t * 5.17 + j)) * end
          fiery[k].set(
            n++,
            R * Math.sin(a),
            -2.44,
            R * Math.cos(a),
            0.32 + s + 0.091 * Math.cos(t * 3 + j),
            a,
            0.18 + s,
            height * 0.95,
            height,
            height * 0.92,
          )
          const f = (seeds[2 * j + k][1] + t * (0.18 + 0.126 * h)) % 1
          const A = a + 0.48 * f,
            length = flare * (0.31 + 1.414 * h) * Math.sin(f * PI)
          const d = R * 0.748 + 6.6 * f
          sparks[k].set(
            m++,
            d * Math.sin(A),
            -1.26 + f * (9 + 7 * h) * end,
            d * Math.cos(A),
            f * 4 + A,
            A,
            s + f * 2.15,
            length * 0.76,
            length,
            length * 0.71,
          )
        }
      fiery[k].commit(n)
      sparks[k].commit(m)
    }
    let n = 0
    if (w.fear > 0.001)
      for (let j = 0; j < 48; j++) {
        const [a, R, h, s] = thick[j]
        const rad = (j * TAU) / 48
        const size = phase(w.fear, 0.24 + h * 0.271, 0.731 + h * 0.26)
        if (Math.cos(rad) > 0.81) continue
        const height = size * (4.27 + 3.04 * h)
        thorn.set(
          n++,
          9.6 * Math.sin(rad),
          3.74 * size,
          9.6 * Math.cos(rad),
          -0.6 - 0.25 * h + 0.057 * Math.sin(t * 1.46 + a),
          rad,
          s * 0.58,
          height * 1.137,
          height,
          height * 0.78,
        )
      }
    thorn.commit(n)
  }
}
