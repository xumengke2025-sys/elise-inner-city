import { clips } from './motion-data.js'
import { T, group, clamp, v, PI, TAU } from '../atelier.js'
const joints = [
  ['hips', null, 388, 956, 0],
  ['spine', 'hips', 386, 814, 0],
  ['chest', 'spine', 375, 646, 3],
  ['neck', 'chest', 372, 479, 0],
  ['head', 'neck', 389, 412, 0],
  ['rightUpper', 'chest', 257, 561, 35],
  ['rightForearm', 'rightUpper', 167, 818, 135],
  ['rightHand', 'rightForearm', 309, 894, 212],
  ['leftUpper', 'chest', 429, 557, -19],
  ['leftForearm', 'leftUpper', 462, 792, 16],
  ['leftHand', 'leftForearm', 560, 628, 170],
  ['rightThigh', 'hips', 330, 962, 0],
  ['rightShin', 'rightThigh', 245, 1419, 37],
  ['rightFoot', 'rightShin', 108, 1950, 89],
  ['leftThigh', 'hips', 446, 962, 0],
  ['leftShin', 'leftThigh', 361, 1419, -37],
  ['leftFoot', 'leftShin', 451, 1950, -89],
  ['chain', 'leftHand', 685, 541, 324],
  ['butterfly', 'leftHand', 721, 449, 319],
  ['scarf', 'chest', 353, 498, -81],
  ['train', 'hips', 381, 865, -50],
  ['hair', 'head', 389, 256, 0],
  ['hat', 'head', 390, 193, 0],
]
const links = Object.fromEntries(
  joints.map(([name, ...rest], i) => [
    name,
    { id: i, parent: rest[0], origin: v(rest[1], -rest[2], rest[3]) },
  ]),
)
const ramp = (x, a, b) => {
  const f = clamp((x - a) / (b - a), 0, 1)
  return f * f * (3 - 2 * f)
}
function influence(id, x, y, z) {
  if (id === 'spine') {
    if (y < 495) return ['neck', 'chest', ramp(y, 395, 491)]
    if (y < 801) return ['chest', 'spine', ramp(y, 600, 801)]
    return ['spine', 'hips', ramp(y, 801, 949)]
  }
  for (let side of ['left', 'right']) {
    if (id === side + 'Thigh') {
      if (y < 1104) return ['hips', id, ramp(y, 925, 1040)]
      if (y < 1750) return [id, side + 'Shin', ramp(y, 1356, 1476)]
      return [side + 'Shin', side + 'Foot', ramp(y, 1830, 1994)]
    }
    if (id === side + 'Upper') {
      const l = side === 'left'
      if (l && x > 539 && y < 705) return ['leftForearm', 'leftHand', ramp(y, 672, 600)]
      if (!l && y > 806 && x > 254) return ['rightForearm', 'rightHand', ramp(x, 288, 345)]
      if ((l && x < 475 && y < 660) || (!l && y < 663)) return ['chest', id, ramp(y, 506, 598)]
      return [id, side + 'Forearm', l ? ramp(x, 445, 496) : ramp(y + 0.117 * (x - 166), 787, 847)]
    }
  }
  if (id === 'chain' && x < 682 && y >= 807) return ['hips', 'chain', ramp(x, 482, 675)]
  if (id === 'scarf') return ['chest', 'scarf', ramp(x, 338, 117)]
  if (id === 'hair') return ['head', 'hair', ramp(y, 230, 449)]
  if (id === 'train') return ['hips', 'train', ramp(y, 866, 1042)]
  return [id, id, 0]
}
export function skin(g, parts) {
  const attr = g.attributes.position
  const indices = new Uint16Array(attr.count * 4),
    weights = new Float32Array(attr.count * 4)
  for (const [name, start, end] of parts)
    for (let i = start; i < end; i++) {
      const [a, b, u] = influence(name, attr.getX(i), -attr.getY(i), attr.getZ(i))
      indices[i * 4] = links[a].id
      indices[i * 4 + 1] = links[b].id
      weights[i * 4] = 1 - u
      weights[i * 4 + 1] = u
    }
  g.setAttribute('skinIndex', new T.BufferAttribute(indices, 4))
  g.setAttribute('skinWeight', new T.BufferAttribute(weights, 4))
  return g
}
// KayKit is authored with a T-pose and short shins. Rebase each motion to the
// resting pose, scale the shoulders, then solve the legs in Elise's proportions.
// The stance moves a planted foot from +234 to -234 in half a gait cycle.
// Share this stride with street traversal so the sole stays put in world space.
export const heading = 0.55
const reach = 234,
  scale = 0.000769
export const strideLength = reach * 4 * scale
const yaw = new T.Quaternion().setFromAxisAngle(v(0, 1, 0), heading),
  unyaw = yaw.clone().invert()
const forward = v(Math.sin(heading), 0, Math.cos(heading))
function motion(name) {
  const clip = clips[name]
  const keys = clip.frames.map((_, i) => (i * clip.duration) / (clip.frames.length - 1))
  const tracks = []
  for (const id of Object.keys(clip.frames[0])) {
    const ref = new T.Quaternion().fromArray(clips.idle.frames[0][id]).invert()
    const amplitude = id.endsWith('Upper')
      ? 0.63
      : id.endsWith('Forearm')
        ? 0.54
        : id.endsWith('Hand')
          ? 0.24
          : id === 'hips'
            ? 0.33
            : 0.81
    const rot = clip.frames.flatMap((frame) => {
      const local = new T.Quaternion().fromArray(frame[id]).multiply(ref)
      const converted = yaw.clone().multiply(local).multiply(unyaw)
      return new T.Quaternion().slerp(converted, amplitude).normalize().toArray()
    })
    tracks.push(new T.QuaternionKeyframeTrack(id + '.quaternion', keys, rot))
  }
  return new T.AnimationClip(name, clip.duration, tracks)
}
const idleClip = motion('idle'),
  walkClip = motion('walk')
const legs = ['left', 'right'].map((side, i) => {
  const a = side + 'Thigh',
    b = side + 'Shin',
    c = side + 'Foot'
  const origin = links[a].origin
  const thigh = links[b].origin.clone().sub(origin),
    shin = links[c].origin.clone().sub(links[b].origin)
  const l = thigh.length(),
    m = shin.length()
  return { a, b, c, origin, thigh: thigh.normalize(), shin: shin.normalize(), l, m, shift: i * 0.5 }
})
function strideIK(bones, leg, phase, blend, grade, radius) {
  const { a, b, c, origin, thigh, shin, l, m, shift } = leg
  const f = (phase + shift) % 1,
    s = Math.max(0, (f - 0.5) * 2)
  const knee = Math.max(0, new T.Euler().setFromQuaternion(bones[b].quaternion).x)
  const travel = f < 0.5 ? 1 - 4 * f : -Math.cos(s * PI)
  const lift = Math.sin(s * PI) * (60 + knee * 92)
  const ankle = links[c].origin
    .clone()
    .lerp(v(origin.x - 27, -1950 + lift, 0).addScaledVector(forward, travel * reach), blend)
  // A planted shoe keeps its world-space heading along the circular dial.
  // Rotate its rest anchor about the centre instead of translating on the
  // tangent. Both arcs meet continuously at toe-off and heel strike.
  const curve = radius > 0 ? (travel * reach * scale) / radius : 0
  if (radius > 0) {
    const pivot = v(-Math.cos(heading), 0, Math.sin(heading)).multiplyScalar(radius / scale)
    const anchor = v(origin.x - 27 - 386, -1950 + lift, 0)
      .add(pivot)
      .applyAxisAngle(v(0, 1, 0), curve)
      .sub(pivot)
    anchor.x += 386
    ankle.copy(links[c].origin).lerp(anchor, blend)
  }
  // Pitch both the sole and the ankle to meet a sloping deck.
  const slope = grade * blend
  const pitch = new T.Quaternion().setFromAxisAngle(v(forward.z, 0, -forward.x), -Math.atan(slope))
  if (curve) pitch.premultiply(new T.Quaternion().setFromAxisAngle(v(0, 1, 0), curve * blend))
  ankle.y += slope * ((ankle.x - 386) * forward.x + ankle.z * forward.z) + 145 * (Math.hypot(1, slope) - 1)
  const hip = origin.clone().add(bones.hips.position).sub(links.hips.origin)
  const axis = ankle.clone().sub(hip)
  const dist = clamp(axis.length(), Math.abs(m - l) + 0.01, m + l - 0.01)
  axis.normalize()
  const h = (l * l - m * m + dist * dist) / (2 * dist),
    r = Math.sqrt(Math.max(0, l * l - h * h))
  const pole = forward.clone().addScaledVector(axis, -forward.dot(axis)).normalize()
  const kneeVector = axis.multiplyScalar(h).addScaledVector(pole, r)
  const tq = new T.Quaternion().setFromUnitVectors(thigh, kneeVector.clone().normalize())
  const sq = new T.Quaternion().setFromUnitVectors(shin, ankle.sub(hip).sub(kneeVector).normalize())
  const foot = bones[c].quaternion.clone()
  bones[a].quaternion.copy(tq)
  bones[b].quaternion.copy(tq).invert().multiply(sq)
  bones[c].quaternion
    .copy(sq)
    .invert()
    .multiply(pitch)
    .multiply(new T.Quaternion().slerp(foot, 0.48 * Math.sin(s * PI) * blend))
}
export function rig(parent, geometry, material) {
  const p = group(parent),
    body = new T.SkinnedMesh(geometry, material)
  p.add(body)
  const bones = {},
    order = []
  for (const [id] of joints) {
    const b = new T.Bone(),
      ref = links[id]
    b.name = id
    b.position.copy(ref.origin)
    if (ref.parent) b.position.sub(links[ref.parent].origin)
    ;(bones[ref.parent] || body).add(b)
    bones[id] = b
    order.push(b)
  }
  body.bind(new T.Skeleton(order))
  body.position.set(-386, 2095, 0)
  body.boundingSphere = new T.Sphere(v(382, -980, 0), 1550)
  p.scale.setScalar(scale)
  // Keep sampled rotations separate. Static tracks are not rewritten by
  // AnimationMixer on every frame, so procedural offsets must never accumulate there.
  const proxy = new T.Group(),
    source = {}
  for (const b of order) {
    const node = new T.Bone()
    node.name = b.name
    source[node.name] = node
    proxy.add(node)
  }
  const mixer = new T.AnimationMixer(proxy)
  const idle = mixer.clipAction(idleClip).play(),
    step = mixer.clipAction(walkClip).play()
  const tmp = new T.Quaternion(),
    eul = new T.Euler(),
    zero = new T.Quaternion()
  function lean(id, x, y, z) {
    bones[id].quaternion.premultiply(tmp.setFromEuler(eul.set(x, y, z)))
  }
  const sin = Math.sin,
    cos = Math.cos
  function pose(time, walk, still = false, cycles = time * 1.12, slope = 0, radius = 0) {
    const a = still ? 0 : 1,
      breath = sin(time * 2.41) * a,
      look = sin(time * 1.08) * a
    const phase = cycles % 1
    idle.time = (time * 0.42) % idleClip.duration
    step.time = phase * walkClip.duration
    idle.setEffectiveWeight(1 - walk)
    step.setEffectiveWeight(walk)
    mixer.update(0)
    for (const b of order) b.quaternion.copy(source[b.name].quaternion)
    if (still) for (const b of order) b.quaternion.identity()
    bones.hips.position.copy(links.hips.origin)
    bones.hips.position.y -= walk * (42 + 14 * cos(TAU * phase * 2) + 87 * Math.abs(slope))
    bones.hips.position.x += walk * 30 * sin(TAU * phase)
    bones.hips.quaternion.identity()
    if (walk > 0) for (const leg of legs) strideIK(bones, leg, phase, walk, slope, radius)
    else for (const leg of legs) for (const id of [leg.a, leg.b, leg.c]) bones[id].quaternion.identity()
    lean('spine', 0.018 * breath, 0.022 * look, 0.018 * look)
    lean('chest', -0.029 * breath, -walk * 0.074 * sin(TAU * phase), 0.021 * breath)
    lean('neck', 0.039 * look, 0.065 * look, -0.025 * breath)
    lean('head', 0.044 * breath, 0.093 * look - 0.46 * walk, -0.03 * look)
    const raise = a * (0.5 + 0.5 * sin(time * 1.15)) ** 4
    lean('leftUpper', 0.044 * look, 0.069 * breath, 0.086 * breath)
    lean('leftForearm', 0.044 * breath, 0.064 * look, 0.062 * look + 0.11 * raise - 0.023)
    // Let the free hand leave the waist; the watch arm stays raised.
    const swing = walk * cos(phase * TAU)
    lean('rightUpper', -0.091 * look - 0.22 * swing, 0.035 * breath, 0.057 * breath + 0.14 * swing)
    lean(
      'rightForearm',
      0.08 * breath + 0.17 * walk,
      -0.041 * look,
      0.062 * look - 0.61 * walk + 0.14 * swing,
    )
    lean('rightHand', 0.055 * breath, 0.11 * swing, -0.16 * walk + 0.057 * look)
    lean('leftHand', -0.082 * look, 0.08 * breath, 0.074 * look - 0.12 * raise)
    // Follow the moving fingers, but allow the chain to hang vertically.
    const wrist = zero.identity()
    for (const id of ['spine', 'chest', 'leftUpper', 'leftForearm', 'leftHand'])
      wrist.multiply(bones[id].quaternion)
    bones.chain.quaternion
      .copy(wrist)
      .invert()
      .multiply(
        tmp.setFromEuler(
          eul.set(0.09 * breath, 0.29 * look, 0.089 * a * sin(time * 3.5) + walk * 0.12 * sin(TAU * phase)),
        ),
      )
    lean('scarf', 0.09 * look, 0.2 * a * sin(time * 2.5), 0.09 * breath)
    lean('train', -0.094 * breath - 0.18 * walk, 0.059 * look, 0)
    lean('hair', 0.049 * breath, -0.066 * look, 0.036 * breath)
    lean('butterfly', 0.12 * look, 0.7 * sin(time * 5.6) * a, 0)
    material.uniforms.blink.value = a * Math.pow(Math.max(0, Math.cos(time * 1.671 + 1.28)), 247)
  }
  return { p, body, joints: bones, pose }
}
