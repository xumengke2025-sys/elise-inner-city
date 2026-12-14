// 30 fps negative. The two aspect ratios share in/out frames and score.
// Every pose and hinge is resampled in world space for the chosen camera.
import { single, blend, phase, unit, ease } from '../src/fold/feelings.js'
const PI = Math.PI
const mix = (a, b, t) => a + (b - a) * t
const exp = (a, b, t) => Math.exp(mix(Math.log(a), Math.log(b), t))
export const fps = 30,
  frames = 1800
export const scenes = [
  [0, '光落在眼里'],
  [45, '掌心的城'],
  [75, '钟响'],
  [116, '城市苏醒'],
  [186, '檐上开花'],
  [225, '喜悦'],
  [320, '飞向窗外'],
  [353, '期待'],
  [399, '爱意'],
  [462, '耳语'],
  [495, '停不下来的表针'],
  [517, '错拍'],
  [549, '焦虑'],
  [615, '恐惧'],
  [672, '日蚀'],
  [690, '我也可以说不'],
  [708, '愤怒'],
  [761, '第一滴雨'],
  [821, '悲伤'],
  [902, '低头'],
  [966, '孤独'],
  [1086, '一封旧信'],
  [1148, '怀念'],
  [1232, '风起'],
  [1287, '纸鹤'],
  [1354, '释然'],
  [1418, '回眸'],
  [1480, '展翼'],
  [1574, '希望'],
  [1644, '心中之城'],
].map(([start, title], i, a) => ({ i, start, title, end: a[i + 1]?.[0] ?? frames }))
const O = (i, amount = 1) => single(i, amount)
const between = (a, b, w) => blend(O(a), O(b), w)
export function at(frame, wide = false) {
  const shot = scenes.find((x) => x.end > frame) || scenes.at(-1)
  const { i, start, end } = shot
  const u = unit((frame - start) / (end - start)),
    e = ease(u)
  const d = (frame - start) / fps,
    T = frame / fps
  const f = (t0, t1) => phase(u, t0, t1)
  const l = (a, b, t = u) => mix(a, b, t)
  const w = (p, h) => (wide ? h : p)
  const fly = (a, b) => exp(a, b, e)
  let V = { cx: 0.5, cy: 0.484, az: 0, sun: w(0.98, 1.23), sunX: 0.475, sharp: 0.44 }
  const plan = (time, weights, view) => {
    const v = { ...V, natural: [2, 4, 6, 11, 17, 21, 24].includes(i), ...view }
    return { T, time, weights, v, shot: i, progress: u }
  }
  const portrait = (time, weights, view) =>
    plan(time, weights, { near: 1, look: 1.84, cy: 0.44, turn: 0.106, pitch: -0.028, sharp: 0.86, ...view })
  switch (i) {
    case 0:
      return portrait(3.49 + d * 0.605, O(0), {
        cx: w(0.469, 0.503),
        cy: w(0.49, 0.497),
        sunX: 0.464,
        look: l(1.968, 1.922),
        turn: l(0.204, 0.097),
        bust: fly(w(1.19, 0.879), w(2.08, 1.404)),
        pitch: l(-0.109, -0.016),
        roll: l(-0.043, 0.012),
        travel: 4.07 + d * 0.44,
        walk: 0.91,
        sharp: 1.19,
      })
    case 1:
      return portrait(1.784 + d * 0.683, O(0), {
        track: 'chain',
        bust: exp(w(0.353, 0.217), w(0.201, 0.132), u * u),
        cy: 0.479,
        turn: l(0.245, 0.137),
        pitch: -0.044,
        rest: true,
        roll: l(-0.063, 0.05),
        sharp: 1.4,
        exposure: 1.033,
      })
    case 2:
      return plan(0.281 + d * 0.624, O(0), {
        track: 'tower',
        cy: 0.479,
        az: l(-0.021, 0.126),
        el: l(0.016, 0.068),
        roll: l(0.05, 0),
        span: exp(w(2.87, 1.927), w(8.546, 7.539), u * (1.28 - 0.28 * u)),
        sharp: 0.779,
        cut: 0,
      })
    case 3:
      return plan(1.18 + d * 0.916, O(0), {
        az: l(0.533, 0.105, e),
        el: l(1.365, 0.421, e),
        aim: [0, 1.94, 0],
        span: fly(w(19.31, 12.649), w(52.1, 25.53)),
        open: f(0.021, 0.89),
        cy: 0.463,
        roll: l(-0.156, 0, e),
        sun: l(0.82, 1.085),
        sharp: 0.18,
      })
    case 4:
      return plan(3.19 + d, between(0, 1, l(0.278, 1.0, e)), {
        track: 'flower',
        id: 11,
        cy: 0.495,
        span: exp(w(5.48, 3.616), w(4.32, 2.873), u),
        el: l(0.328, 0.577),
        az: l(-0.666, -0.115),
        roll: l(-0.04, 0.031),
        sharp: 1.365,
        natural: true,
      })
    case 5:
      return plan(4.29 + d * 0.78, between(0, 1, l(0.352, 1, f(0.015, 0.795))), {
        cy: 0.472,
        span: exp(w(38.1, 20.2), w(68.162, 35.14), 0.81 * e + 0.19 * u),
        el: l(0.343, 0.698, e),
        az: l(-0.391, 0.247),
        aim: [0, l(1.495, -0.133), 0],
        sunX: l(0.432, 0.555),
        sharp: 0.317,
      })
    case 6:
      return plan(1.83 + d * 0.763, between(1, 2, l(0.779, 1, f(0, 0.668))), {
        track: 'balloon',
        id: 1,
        span: exp(w(8.01, 5.998), w(3.519, 2.413), u),
        az: l(0.006, 0.769),
        el: l(0.16, -0.227),
        cy: l(0.363, 0.641),
        cx: l(0.74, 0.192, e),
        sharp: 1.28,
        roll: l(0.097, -0.031),
      })
    case 7:
      return plan(2.68 + d, O(2), {
        span: exp(w(46.593, 28), w(65.916, 31.984), e),
        el: l(0.066, 0.345, e),
        az: l(-0.38, 0.067),
        aim: [0, 4.26, 0],
        sunX: 0.45,
        roll: l(0.026, -0.011),
      })
    case 8:
      return plan(4.231 + d, between(2, 3, f(-0.16, 0.847)), {
        span: exp(w(49.51, 26.8), w(56.724, 30.72), e),
        el: l(0.239, 0.075),
        az: l(0.067, -0.009),
        aim: [0, 3.974, 0],
        sunX: 0.502,
        sun: w(0.853, 1.013),
        sharp: 0.198,
      })
    case 9:
      return portrait(4.25 + d * 0.697, between(3, 4, f(0.35, 1.25)), {
        look: 1.677,
        cx: w(0.403, 0.482),
        bust: l(w(3.604, 2.304), w(2.104, 1.463)),
        travel: 5.485 + d * 0.514,
        turn: l(0.123, 0.061),
        pitch: -0.113,
        roll: l(0, 0.023),
      })
    case 10:
      return portrait(1.54 + d * 0.57, O(4, 0.64 + 0.36 * e), {
        track: 'chain',
        cy: 0.5,
        bust: exp(w(0.249, 0.178), w(0.139, 0.095), e),
        turn: 0.168,
        pitch: -0.064,
        rest: true,
        roll: l(0.041, 0.24, e),
        sharp: 1.34,
      })
    case 11:
      return plan(3.41 + d * 1.278, O(4), {
        aim: [-12.732, 3.65, -5.021],
        span: exp(w(7.69, 5.27), w(18.55, 12.58), u),
        az: l(0.207, -0.262),
        el: l(0.038, 0.281),
        roll: l(0.24, -0.179),
        cy: 0.46,
        cx: l(0.494, 0.204),
        sharp: 0.931,
      })
    case 12:
      return plan(4.771 + d * 1.045, O(4), {
        az: l(-0.53, 0.287),
        el: l(0.715, 0.322, e),
        span: exp(w(44.021, 24.52), w(63.08, 31.127), e),
        aim: [0, 2.632, 0],
        roll: l(-0.19, 0.075) + 0.04 * Math.sin(8.3 * d),
        sunX: 0.444,
        sharp: 0.354,
      })
    case 13:
      return plan(6.918 + d * 0.781, between(4, 5, f(-0.063, 0.868)), {
        az: l(0.288, 0.006),
        el: l(0.321, 0.646),
        span: exp(w(61.992, 30.146), w(39.02, 23.117), e),
        aim: [0, l(2.62, 3.09), 0],
        roll: l(0.078, -0.033),
        sunX: 0.501,
        sunY: 0.589,
        sharp: 0.246,
      })
    case 14:
      return portrait(4 + d * 0.412, O(5), {
        cy: 0.539,
        look: 1.971,
        bust: exp(w(1.88, 1.039), w(1.13, 0.731), u),
        pitch: -0.025,
        turn: 0.084,
        sunX: 0.51,
        roll: l(-0.032, -0.082),
      })
    case 15:
      return portrait(4.244 + d * 0.684, between(5, 6, f(-0.147, 0.51)), {
        look: 1.916,
        cy: 0.55,
        bust: l(w(1.168, 0.682), w(1.75, 1.09), u * u),
        pitch: l(-0.064, -0.177),
        turn: 0.124,
        sunX: 0.51,
        roll: l(-0.082, 0.08),
      })
    case 16:
      return plan(7.1 + d * 0.953, between(5, 6, f(-0.216, 0.555)), {
        az: l(0.23, -0.37),
        el: l(0.742, 0.264, e),
        aim: [0, 2.761, 0],
        span: exp(w(22.3, 13.82), w(69.326, 29.014), f(-0.052, 0.73)),
        roll: l(0.099, -0.053) + 0.038 * Math.sin(20 * d) * (1 - u),
        sun: l(1.371, 0.919),
        exposure: 1 + 0.192 * Math.sin(u * PI) ** 6,
      })
    case 17:
      return plan(1.12 + d * 0.972, O(7), {
        track: 'boat',
        cy: l(0.568, 0.636),
        az: l(-0.431, 0.239),
        el: l(0.277, 0.116),
        span: exp(w(4.467, 2.115), w(7.774, 4.041), e),
        sharp: 1.172,
        sun: 0.814,
        roll: l(-0.044, 0.016),
      })
    case 18:
      return plan(3.068 + d * 0.774, O(7, l(0.537, 1, f(-0.02, 0.907))), {
        cy: 0.487,
        az: l(0.114, -0.269),
        el: l(0.129, 0.488),
        aim: [0, 1.121, 0],
        span: exp(w(38.343, 18.143), w(56.6, 28.21), e),
        sunX: 0.41,
        sharp: 0.477,
      })
    case 19:
      return portrait(3.417 + d * 0.487, O(7), {
        look: l(1.828, 1.964),
        bust: exp(w(2.433, 1.694), w(1.822, 1.25), u),
        turn: l(0.237, 0.086),
        pitch: l(-0.135, 0.003),
        travel: 4.43 + d * 0.41,
        cy: 0.44,
        cx: w(0.442, 0.488),
        walk: 0.845,
      })
    case 20:
      return plan(5.25 + d * 0.885, between(7, 8, f(-0.038, 0.821)), {
        az: l(-0.276, 0.037),
        el: l(0.698, 1.014, e),
        span: exp(w(29.3, 15.294), w(74.16, 40.718), 0.762 * e + 0.238 * u),
        aim: [0, 1.581, 0],
        sunX: 0.5,
        sunY: l(0.51, 0.437),
        cy: 0.442,
        sharp: 0.238,
      })
    case 21:
      return plan(0.114 + d * 0.693, O(9, l(0.788, 1, e)), {
        track: 'letter',
        id: 0,
        span: l(w(6.731, 4.04), w(4.5, 2.899)),
        cy: 0.465,
        el: l(0.132, -0.218),
        az: l(-1.02, -0.22),
        sharp: 1.15,
        roll: l(-0.011, 0.091),
      })
    case 22:
      return plan(1.528 + d * 0.746, O(9, l(0.413, 1, f(-0.19, 0.846))), {
        el: l(0.833, 0.422),
        az: l(-0.279, 0.042, e),
        aim: [0, 0.264, 0],
        span: exp(w(45.51, 20.341), w(68.57, 31.37), e),
        cy: 0.489,
        sunY: 0.546,
        roll: l(0.087, 0),
        sharp: 0.38,
      })
    case 23:
      return portrait(3.47 + d * 0.787, between(9, 10, f(0.191, 1.373)), {
        look: l(1.924, 1.75),
        bust: l(w(1.721, 1.167), w(2.704, 1.674)),
        turn: l(0.176, 0.06),
        pitch: -0.103,
        cy: 0.426,
        cx: w(0.417, 0.473),
        travel: 4.247 + d * 0.68,
      })
    case 24:
      return plan(2.111 + d * 0.885, O(10, l(0.552, 1, f(-0.039, 0.72))), {
        track: 'crane',
        id: 91,
        span: l(w(6.94, 4.57), w(6.607, 4.571)),
        az: l(0.145, 1.496),
        el: l(0.533, 0.247),
        cy: l(0.533, 0.441),
        sharp: 1.38,
        roll: l(0.054, -0.074),
      })
    case 25:
      return plan(4.091 + d, O(10, l(0.63, 1, f(-0.17, 0.818))), {
        el: l(0.721, 0.303),
        az: l(0.761, 0.053),
        aim: [0, l(2.359, 3.397), 0],
        span: exp(w(23.062, 14.824), w(60.386, 29.914), e),
        cy: 0.513,
        roll: l(-0.088, 0.043),
        sharp: 0.441,
        sunX: 0.493,
      })
    case 26:
      return portrait(4.029 + d * 0.769, O(10), {
        travel: 3.509 + d * 0.86,
        look: 1.46,
        bust: exp(w(4.927, 3.761), w(3.271, 2.366), e),
        cy: 0.48,
        turn: l(-0.261, 0.136),
        pitch: l(0.118, -0.104),
        sunX: 0.426,
        sunY: 0.458,
        roll: l(0.046, -0.018),
      })
    case 27:
      return plan(5.613 + d * 0.9, between(10, 11, f(-0.019, 0.847)), {
        az: l(-0.438, 0.078, e),
        el: l(0.822, 0.27, e),
        aim: [0, l(3.06, 4.726), 0],
        span: exp(w(29.5, 17.741), w(86.35, 39.987), e),
        cy: 0.492,
        sunX: 0.5,
        sunY: 0.511,
        sun: l(0.92, 1.06),
        roll: l(-0.048, 0.013),
        sharp: 0.273,
      })
    case 28:
      return plan(8.415 + d * 0.818, O(11), {
        az: l(0.268, -0.247),
        el: l(0.184, 0.331),
        aim: [0, 4.932, 0],
        span: exp(w(70.898, 34.874), w(36.221, 16.829), e),
        sunX: 0.512,
        sunY: 0.546,
        sun: 1.232,
        sharp: 0.56,
      })
    case 29:
      return portrait(3.24 + d * 0.462, between(11, 0, 0.38 * f(0.22, 0.99)), {
        travel: 3.798 + d * 0.362,
        walk: 0.974,
        cx: w(0.439, 0.699),
        cy: w(0.363, 0.463),
        turn: l(0.155, 0.013, e),
        pitch: l(-0.092, -0.032),
        bust: exp(w(2.874, 2.27), w(3.889, 3.227), e),
        look: w(1.686, 1.528),
        sunX: w(0.457, 0.698),
        sunY: w(0.598, 0.48),
        sun: w(1.19, 1.405),
        sharp: 1.28,
      })
  }
  throw Error('frame ' + frame)
}
