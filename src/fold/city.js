import { T, PI, TAU, v, group, rng, mix } from '../atelier.js'
import { part, Paper, ink, slate, gold, cream, rose, leaf } from './paper.js'
import { house, landmark, trees, belfry } from './architecture.js'
import { pocket, page, bridges, floor, deck, edge } from './watch.js'
import { ease, phase, unit } from './feelings.js'

const stagger = [0, 0.76, -0.46, 0.41, -0.26, 0.99, -0.33, 0.53]
const drift = [1.21, -0.78, -1.35, 0.62, 0.77, 0.28, -0.61, 0.385]
const index = [1, 3, 5, 7, 6, 4, 2, 0]
export function city(parent) {
  const main = group(parent)
  const watch = pocket(main)
  const r = rng(172906)
  const homes = Array.from({ length: 15 }, (_, i) => house(i))
  const spires = Array.from({ length: 4 }, (_, i) => landmark(i))
  const tree = trees()
  const districts = [],
    buildings = []
  let clock
  for (let i = 0; i < 8; i++) {
    const theta = (i * TAU) / 8
    const g = group(main),
      sheet = group(g, 0, 0, deck)
    g.rotation.y = theta
    const road = part(sheet, page(i))
    const bridge = bridges(g)
    const front = (1 + Math.cos(theta)) / 2
    const scale = 1.005 - 0.389 * front
    const houses = []
    const build = (x, z, type, rot, size, tall, mark = false) => {
      const hinge = group(sheet, x, 0.008, z - deck)
      const obj = part(hinge, mark ? spires[type] : homes[type])
      obj.rotation.y = rot
      obj.scale.set(size, tall, size)
      const entry = { hinge, obj, x, z, tall, size, mark, seed: r(), side: Math.sign(x) || 1, theta, i }
      houses.push(entry)
      buildings.push(entry)
    }
    for (const side of [-1, 1]) {
      const arch = () => Math.floor(r() * homes.length)
      const z = r(6.134, 6.358)
      build(1.23 * side, z, arch(), -0.41 * side + PI, 0.768, scale * 0.735)
      build(
        (i === 4 ? 1.231 : 1.61) * side,
        i === 4 ? 7.392 : 7.825,
        arch(),
        PI + side * 0.13,
        i === 4 ? 0.708 : 0.796,
        scale * r(0.775, 1.05),
      )
      build(2.56 * side, 9.53, arch(), side * 0.234, 0.83, scale * r(0.83, 1.18))
      build(
        (i === 4 ? 2.21 : 1.035) * side,
        i === 4 ? 8.36 : 9.995,
        arch(),
        PI + side * 0.186,
        0.748,
        scale * r(0.67, 0.974),
      )
      build(3.42 * side, 10.934, arch(), side * 0.39, 0.824, scale * r(0.683, 0.959))
      build(1.854 * side, 11.29, arch(), side * 0.111, 0.79, scale * r(0.84, 1.13))
      for (const [x, l] of [
        [0.97, 5.011],
        [1.87, 8.81],
        [2.175, 6.827],
        [0.814, 11.515],
      ]) {
        const t = part(sheet, tree)
        t.scale.setScalar(r(0.51, 0.79))
        t.position.set(side * x, 0, l - deck)
      }
    }
    if (i === 4) {
      const h = group(sheet, 0, 0, 9.511 - deck)
      h.rotation.y = PI
      clock = belfry(h)
      clock.base = h
      houses.push({
        hinge: clock.tower,
        obj: clock.tower,
        x: 0,
        z: 9.079,
        mark: true,
        seed: 0.17,
        side: 1,
        theta,
        i,
        clock: true,
        tall: 1.074,
      })
    } else if (i !== 0) {
      build(0, 7.94, (i + 1) % 4, PI, i % 2 ? 0.76 : 0.774, scale * (i % 2 ? 1.02 : 1.11), true)
    }
    districts.push({ i, theta, g, sheet, bridge, front, houses })
  }
  const snapshots = () =>
    districts.map(({ sheet, houses }) => ({
      hinge: sheet.position.toArray(),
      pitch: sheet.rotation.x,
      slant: sheet.rotation.z,
      roof: houses[0].hinge.rotation.toArray().slice(0, 3),
      height: houses[0].obj.scale.y,
    }))
  function step(t, w, amount = 1) {
    const { still, bloom, lift, love, rush, fear, rage, tide, apart, past, free, dawn } = w
    const time = t * 0.76
    const clockTime =
      t * 0.71 +
      5.71 * rush * Math.sin(t * 2.59) +
      1.02 * rage * Math.sin(3.3 * t) -
      0.9 * past * Math.sin(t * 0.61)
    watch(time, w, clockTime)
    for (const { i, theta, g, sheet, bridge, front, houses } of districts) {
      const s = i % 2 ? 1 : -1
      const delay = index[i] / 7
      const blossom = phase(bloom, 0.21 * delay, 0.843 + 0.157 * delay)
      const opening = phase(amount, delay * 0.18, 0.74 + delay * 0.26)
      const breathe = Math.sin(t * 1.18 - theta * 0.7)
      const tremor = Math.sin(t * 4.6 + i * 1.96)
      const split = phase(apart, 0, 0.81 + 0.18 * delay)
      const spread = split * (5.06 + 1.989 * delay + Math.sin(t * 0.474 + theta) * 0.26)
      const terror = phase(fear, 0.18 * delay, 0.84 + delay * 0.16)
      const y =
        1.05 -
        1.66 * front +
        0.065 * Math.sin(theta * 2) +
        still * 0.374 * breathe +
        blossom * (0.76 * s + 0.19 * Math.cos(t * 2.25 + theta)) +
        lift * (0.46 + 0.34 * Math.sin(t + theta)) +
        rush * tremor * 0.856 +
        rage * (stagger[i] * 1.66 + 0.21 * Math.sin(t * 6 + i)) -
        tide * (1.13 + front * 0.24 + stagger[i] * 0.48) +
        split * (drift[i] - 1.14 + 0.305 * Math.sin(0.57 * t + i)) -
        past * 0.61 +
        free * (0.51 * Math.sin(theta + t * 0.79) - 0.16) +
        dawn * (2.76 * (1 - front) + s * 0.641)
      const expand =
        spread +
        1.107 * blossom +
        0.52 * still +
        love * 0.74 +
        1.427 * Math.sin(love * PI) +
        rage * 1.072 +
        free * 0.97 +
        lift * 0.34 +
        past * 0.39 +
        1.441 * dawn
      g.rotation.y =
        theta +
        0.024 * still * breathe +
        0.115 * blossom +
        0.081 * rush * Math.sin(t * 2 + i * 0.72) +
        0.051 * rage * s +
        0.029 * split * s +
        0.247 * dawn +
        0.11 * free
      sheet.position.set(0, y, deck + expand)
      sheet.rotation.order = 'YXZ'
      const foldX =
        0.021 * breathe * still +
        0.06 * blossom +
        0.04 * lift * Math.sin(i + time) +
        rush * 0.236 * Math.sin(i + t * 4) -
        terror * (1.171 - 0.59 * (i === 0 ? 1 : 0) + s * 0.069) +
        rage * (s * 0.36 + 0.036 * tremor) +
        split * 0.099 * Math.cos(theta * 2 + t * 0.33) +
        tide * 0.054 +
        past * 0.037 +
        free * 0.164 -
        0.11 * dawn
      sheet.rotation.set(
        mix(1.39, foldX, opening),
        0.022 * breathe * still + 0.04 * split * s + 0.012 * love * s,
        rush * 0.239 * tremor +
          rage * (-s * 0.258 + 0.041 * tremor) +
          split * 0.142 * Math.sin(time + theta) +
          0.041 * free * breathe,
      )
      sheet.scale.x = 1 - 0.438 * terror - 0.128 * rush - 0.084 * rage - 0.054 * split - 0.38 * (1 - opening)
      const hanging = unit(
        Math.max(phase(apart, 0.04, 0.43), phase(rage, 0.05, 0.63), phase(fear, 0.08, 0.77), 1 - opening),
      )
      bridge(deck + expand, y, hanging)
      const twist = phase(fear, 0.18, 1)
      for (const { hinge, obj, seed, side, z, x, mark, tall, clock: isClock } of houses) {
        const ddl = (z - 5.5) / 6.8
        const fan = phase(free, seed * 0.54, 0.65 + seed * 0.38)
        const flat = phase(past, seed * 0.23, 0.94) * (0.37 + 0.311 * seed)
        const up = phase(lift, seed * 0.24, 0.883 + seed * 0.103)
        const rise = phase(dawn, 0.26 * seed, 0.81 + 0.19 * seed)
        const bow = phase(bloom, 0.28 * seed + ddl * 0.08, 0.97)
        const f = phase(opening, 0.16 * seed, 0.82 + 0.168 * seed)
        const bend = 0.137 * still * Math.sin(t * 0.99 - 0.67 * ddl)
        const panic = rush * Math.sin(t * (4 + seed * 2) + seed * 18)
        const flare = phase(rage, seed * 0.24, 1)
        const collapse = Math.max(fan, flat, 1 - f)
        const lean = bow * (0.186 + 0.036 * Math.sin(t * 2 + seed * 22))
        hinge.rotation.x =
          (isClock ? -1 : 1) * (lean * 0.47 + 0.197 * panic - 0.23 * twist - 0.214 * flare - 0.077 * rise) +
          (0.085 * side * split + 0.08 * tide * Math.sin(t * 0.481 + seed * 6))
        hinge.rotation.z =
          (isClock ? 0 : side) *
          (lean * -0.84 + 0.084 * panic + 0.098 * flare + 0.065 * split - 0.072 * love + 0.04 * rise)
        const H =
          tall *
          (1 +
            bend +
            bow * 0.157 +
            up * (0.25 + seed * 0.498 + (isClock ? 0.396 : 0)) +
            0.17 * panic +
            flare * (0.21 + seed * 0.49) +
            twist * 0.05 +
            rise * (0.162 + seed * 0.285))
        if (isClock) {
          hinge.scale.set(1.093, H * (1 - 0.64 * collapse) * (1 - 0.45 * twist), 1.093)
          hinge.rotation.x -= 0.234 * collapse + 0.083 * bow
        } else {
          // Folding wall and gable close together to finish flush with the page.
          hinge.rotation.x += side * 1.398 * collapse
          obj.scale.y = H * (1 - 0.7 * collapse - 0.14 * twist)
          obj.scale.z = (1 - 0.968 * collapse) * obj.scale.x
          hinge.position.y = 0.008 + Math.sin(collapse * 1.398) * obj.scale.z * 0.9
        }
      }
    }
    for (const h of clock.hands) h.rotation.z = -0.56 - clockTime * 1.51
  }
  return { marks: {}, step, snapshots, districts, buildings, clock }
}
