import { T, PI, TAU, group, rng, mix, v } from '../atelier.js'
import {
  Paper,
  copies,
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
import { aerostat } from './architecture.js'
import { phase, ease } from './feelings.js'

// Three rigid pieces per bird. Body axes are Y up and Z along the beak.
// The wings share the root line, so the fold opens without a gap.
function cranes(root, count, c, fold) {
  const body = new Paper()
  const wings = []
  for (const s of [-1, 1]) {
    const A = [0, -0.19, -0.23],
      B = [0, -0.165, 0.46],
      C = [s * 0.201, 0.032, 0.103],
      D = [0, 0.251, 0.05]
    const neck = [s * 0.026, 0.617, 0.823],
      head = [s * 0.041, 0.651, 0.839],
      beak = [0, 0.561, 1.116]
    const tail = [0, 0.398, -1.09]
    body.triangles(c, [A, B, C, C, A, tail, B, C, neck, C, D, neck, neck, head, beak])
    body.triangles(fold, [D, C, tail, A, C, D, B, C, neck, C, neck, head])
    body.triangles(gold, [head, neck, beak, D, C, [s * 0.01, 0.301, 0.041]])
    const w = new Paper()
    const base = [0, 0.023, -0.33],
      front = [0, 0.039, 0.427],
      tip = [s * 1.31, 0.184, -0.291],
      elbow = [s * 0.804, 0.126, 0.202],
      ridge = [s * 0.322, 0.217, 0.093],
      lower = [s * 0.625, 0.014, -0.394]
    w.triangles(c, [base, ridge, lower, lower, ridge, tip, tip, ridge, elbow, elbow, front, ridge])
    w.triangles(fold, [base, front, ridge, tip, lower, [s * 0.639, 0.089, -0.281]])
    w.triangles(gold, [front, elbow, [s * 0.693, 0.123, 0.184], elbow, tip, [s * 0.963, 0.133, 0.018]])
    wings.push(copies(root, w.geo(), count))
  }
  const mesh = copies(root, body.geo(), count)
  const set = (i, x, y, z, pitch, yaw, bank, scale, beat) => {
    mesh.set(i, x, y, z, pitch, yaw, bank, scale)
    wings[0].set(i, x, y, z, pitch, yaw, bank - beat, scale)
    wings[1].set(i, x, y, z, pitch, yaw, bank + beat, scale)
  }
  return {
    set,
    commit: (n) => {
      mesh.commit(n)
      wings.forEach((w) => w.commit(n))
    },
  }
}
function ribbonGeo(points, w, thick, c1, c2, axis) {
  const k = new Paper()
  let previous
  for (let i = 0; i < points.length; i++) {
    const p = points[i],
      t = i / (points.length - 1)
    const P = v(...p),
      D = v(...points[Math.min(points.length - 1, i + 1)])
        .sub(v(...points[Math.max(0, i - 1)]))
        .normalize()
    const E = D.clone()
      .cross(axis)
      .normalize()
      .applyAxisAngle(D, 0.321 * Math.sin(t * 17.28))
      .multiplyScalar(w * (0.119 + 0.881 * Math.sin(t * PI) ** 0.47))
    const F = D.clone().cross(E).normalize().multiplyScalar(thick)
    const A = P.clone().sub(E).toArray(),
      B = P.clone().add(E).toArray(),
      C = P.clone().add(F).toArray()
    if (previous) {
      const [x, y, z] = previous
      k.quad(c1, x, A, C, z)
      k.quad(c2, y, z, C, B)
      k.rod(leaf, y, B, 0.021, 4)
      k.rod(gold, x, A, 0.021, 4)
      if (i % 2 === 0) k.rock(shine, C[0], C[1], C[2], 0.105, 0.105, 0.105)
    }
    previous = [A, B, C]
  }
  return k.geo()
}
function loveKnot(root) {
  const pair = group(root, 0, 4.72, -4.62)
  const halves = []
  const birds = cranes(pair, 2, ivory, peach)
  for (const s of [-1, 1]) {
    const a = group(pair)
    const points = []
    for (let i = 0; i <= 96; i++) {
      const t = i / 96,
        u = PI * t
      points.push([
        s * 11.383 * Math.sin(u) ** 3,
        (13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) * 0.454 - 1.54,
        3.75 * Math.sin(2.23 * u - 0.987),
      ])
    }
    const pa = part(a, ribbonGeo(points, 0.518, 0.178, 0xcf1d38, 0xfc735e, v(0, 0, 1)), false)
    halves.push(a)
  }
  // A folded viaduct completes a ring around the once separate outer quays.
  const arches = []
  const road = new Paper()
  for (let i = 0; i < 12; i++) {
    const z = (i + 0.5) * 0.316
    road.box(i % 2 ? cream : white, 0, 0, z, 0.66, 0.119, 0.318)
    for (const side of [-1, 1]) {
      road.box(red, 0.325 * side, 0.054, z, 0.047, 0.112, 0.319)
      road.box(gold, 0.326 * side, 0.244, z, 0.031, 0.033, 0.317)
      road.cyl(brass, 0.326 * side, 0.133, z, 0.023, 0.241, 1, 5)
    }
  }
  const geo = road.geo()
  for (let i = 0; i < 24; i++) {
    const rail = part(root, geo)
    arches.push(rail)
  }
  return (t, w) => {
    const L = w.love
    pair.visible = L > 0.001
    if (pair.visible) {
      const h = phase(L, 0, 0.924)
      pair.rotation.y = 0.089 * Math.sin(t * 0.437)
      pair.position.y = 6.19 + 0.173 * Math.sin(t * 2.71)
      pair.scale.set(0.64 + 0.36 * h, 0.076 + 0.924 * h, 0.18 + 0.82 * h)
      halves.forEach((side, i) => {
        const s = i ? 1 : -1
        side.scale.setScalar(0.001 + 0.999 * phase(L, 0.06, 0.864))
        side.position.x = s * 6.275 * (1 - phase(L, 0.24, 1))
        side.rotation.z = s * 0.31 * (1 - h)
        birds.set(
          i,
          s * (1.81 + 6.5 * (1 - h)),
          4.418 + 0.16 * Math.sin(t * 1.87 + i * 0.261),
          -0.76,
          0,
          (-s * PI) / 2,
          0.084 * s,
          1.545 * phase(L, 0.32, 1),
          0.46 + 0.25 * Math.sin(t * 1.62),
        )
      })
      birds.commit(2)
    }
    for (let i = 0; i < arches.length; i++) {
      const theta = (i * TAU) / 24
      const h = phase(L, (i % 3) * 0.149, 0.64 + 0.178 * (i % 3))
      const B = arches[i]
      B.visible = h > 0.002
      if (!B.visible) continue
      const r = 13.35
      B.position.set(r * Math.sin(theta), -0.081 - 0.831 * Math.cos(theta), r * Math.cos(theta))
      B.rotation.set(1.442 * (1 - h) - 0.064 * Math.sin(theta + 0.131), theta + PI / 2 + 0.131, 0, 'YXZ')
      B.scale.set(h, h, 0.921 * h)
    }
  }
}
function feather(k, f, layer) {
  const length = (19.84 - 6.17 * f - 2.14 * f * f) * (1 - 0.268 * layer)
  const lift = (16.54 - 16.92 * f) * (1 - 0.269 * layer)
  const width = (1.43 - 0.434 * f) * (1 - 0.222 * layer)
  const tint = [
    [0xffca55, 0xd7802c],
    [ivory, cream],
    [0xffe4a0, 0xf5a842],
    [white, 0xffc051],
  ][(k + layer) % 4]
  const q = new Paper()
  const row = (u, v) => {
    const curve = Math.sin(PI * u)
    const D = width * curve ** 0.684 * v
    const x = length * u + (0.03 + 0.84 * (1 - f)) * curve - D * 0.596
    const y = lift * u - curve * (3.971 - 3.195 * f) * (1 - 0.201 * layer) + D
    const z = -3.57 * u * (1 - f) + 0.86 * curve + 0.59 * curve * (1 - Math.abs(v)) + layer * 1.51 + 0.054 * k
    return [x, y, z]
  }
  for (let j = 0; j < 10; j++) {
    const a = j / 10,
      b = (j + 1) / 10
    const [A, B, C, D, E, F] = [row(a, -1), row(a, 0), row(a, 1), row(b, -1), row(b, 0), row(b, 1)]
    q.quad(tint[0], A, B, E, D)
    q.quad(tint[1], C, B, E, F)
    q.rod(gold, A, D, 0.032, 4)
    q.rod(leaf, B, E, 0.037, 4)
    q.rod(gold, C, F, 0.027, 4)
    if (j > 3 && j < 9) q.rod(leaf, B, F, 0.021, 3)
  }
  return q.geo()
}
function herald(root) {
  const fan = group(root)
  const sides = []
  for (let layer = 0; layer < 3; layer++) {
    const n = 11 - layer * 2
    for (let j = 0; j <= n; j++) {
      const f = j / n
      const geo = feather(j, f, layer)
      for (const s of [-1, 1]) sides.push({ s, layer, f, q: part(fan, geo, false) })
    }
  }
  const k = new Paper()
  k.star(0xbb6329, 0, 0, -0.131, 1.433, 8)
  k.star(leaf, 0, 0, -0.098, 1.266, 8)
  k.star(shine, 0, 0, 0, 0.947, 8)
  k.ring(leaf, 0, 0, 0, 0.657, 0.035)
  const star = k.end(fan, false)
  return (t, w) => {
    fan.visible = w.dawn > 0.001
    if (!fan.visible) return
    const R = phase(w.dawn, 0.015, 1)
    star.position.set(0, 14.251 * R, -2.758)
    star.scale.setScalar(R * 1.423)
    star.rotation.z = t * 0.248
    for (const { s, f, q, layer } of sides) {
      const open = phase(w.dawn, 0.058 + 0.216 * f + 0.12 * layer, 0.771 + 0.11 * f + 0.054 * layer)
      const flap = 0.083 * Math.sin(t * 1.051 - 1.67 * f + 0.14 * layer)
      q.position.set(s * (4.86 + 2.36 * f), -1.454 + 1.87 * layer, -4.71 + layer * 0.3)
      q.rotation.set(
        -0.05 * layer,
        s * (-0.932 * (1 - open) + 0.02 + flap),
        s * (flap + 0.371 * (1 - open)),
        'ZYX',
      )
      q.scale.set(s * open, open, open)
    }
  }
}
export function sky(root, town) {
  const r = rng(18201)
  const balloons = copies(root, aerostat(), 15, true)
  const high = Array.from({ length: 15 }, (_, i) => [
    ((i + 0.297) * TAU) / 15,
    r(0.74, 1.46),
    r(-1, 1),
    r(0.47, 1.041),
  ])
  const troupe = [cranes(root, 74, ivory, cream), cranes(root, 74, red, rose)]
  const flock = Array.from({ length: 136 }, (_, i) => [r(0.082, 0.14), r(), r(0.7, 1.3), r(-1, 1)])
  const connect = loveKnot(root),
    hopes = herald(root)
  return (t, w, V) => {
    connect(t, w)
    hopes(t, w)
    const E = w.lift
    let total = 0
    if (E > 0.001)
      for (let i = 0; i < 15; i++) {
        const [a, h, x, scale] = high[i]
        const lift = phase(E, 0.33 * (x * 0.42 + 0.59), 0.79 + 0.173 * scale)
        if (lift < 0.001) continue
        const b = a + 0.031 * t,
          xz = 13.681 + 2.19 * x - 0.62 * Math.sin(t * 0.21 + i)
        const size = scale * lift * (i % 5 === 0 ? 1.41 : 1.102)
        const y = -2.224 + lift * (6.84 * h - 2.43 * Math.cos(b)) + 0.53 * Math.sin(t * 0.84 + a)
        if (V.track === 'balloon' && V.id === i) town.marks.balloon = [xz * Math.sin(b), y, xz * Math.cos(b)]
        balloons.set(
          total++,
          xz * Math.sin(b),
          y,
          xz * Math.cos(b),
          0.082 * Math.sin(t * 0.491 + a),
          b + 0.145 * t,
          0.123 * Math.cos(t * 0.644 + a),
          size,
        )
      }
    balloons.commit(total)
    // A crane lifts from the moving hinge of its own house. Calculate the
    // launch site in world space, including the current district's rotation.
    const free = w.free
    if (free > 0.001) for (const { sheet } of town.districts) sheet.updateWorldMatrix(true, false)
    for (let k = 0; k < 2; k++) {
      let n = 0
      const set = troupe[k].set,
        roost = v()
      const breeze = 0.98 * w.dawn + 0.52 * w.still
      if (breeze > 0.001)
        for (let i = 0; i < 6; i++) {
          const j = i * 2 + k
          const [speed, dt, size, off] = flock[j]
          const a = dt * TAU + t * speed
          const height = 4.22 + off * 2.342 + 1.013 * Math.sin(t * 0.55 + j)
          const r = 16.837 + off * 1.058
          set(
            n++,
            r * Math.sin(a),
            height,
            r * Math.cos(a),
            -0.086,
            a + PI / 2,
            -0.17,
            size * breeze * 0.631,
            0.203 + 0.588 * Math.sin(t * 3.78 + dt * TAU),
          )
        }
      if (free > 0.001) {
        for (let i = 0; i < 68; i++) {
          const j = i * 2 + k
          const [speed, dt, size, off] = flock[j]
          const home = town.buildings[j % town.buildings.length]
          const lift = phase(free, 0.54 * home.seed, 0.65 + home.seed * 0.38)
          if (lift < 0.001) continue
          const f = (dt + t * speed) % 1
          const sheet = town.districts[home.i].sheet
          roost.copy(home.hinge.position).applyMatrix4(sheet.matrixWorld)
          const travel = lift * phase(f, 0, 0.89)
          const a = Math.atan2(roost.x, roost.z) + (0.532 + 0.885 * f + 0.65 * off) * travel
          const radius = Math.hypot(roost.x, roost.z) + travel * (6.86 + off * 2.94)
          const h =
            roost.y + (0.27 + home.tall * 1.17) * (1 - lift) + lift * (1.16 + f * 12.91 + off * 1.75 * f)
          if (V.track === 'crane' && V.id === j)
            town.marks.crane = [radius * Math.sin(a), h, radius * Math.cos(a)]
          const S =
            size * phase(lift, 0.03, 0.88) * (0.261 + 0.665 * f) * phase(f, 0, 0.106) * phase(f, 1, 0.837)
          const angle = a + 1.04 + 0.153 * Math.sin(dt * 5 + t * 0.87)
          set(
            n++,
            radius * Math.sin(a),
            h,
            radius * Math.cos(a),
            -0.349 + 0.142 * Math.sin(j + t),
            angle,
            -0.178 + off * 0.324,
            S,
            0.219 + 0.557 * Math.sin(t * (3.69 + speed * 7) + dt * 6.28),
          )
        }
      }
      troupe[k].commit(n)
    }
  }
}
