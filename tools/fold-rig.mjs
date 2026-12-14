import { inProject } from './fold-paths.mjs'
import * as T from 'three'
import { figureScale, pace, radius, onDial, surfaceHeight, speed } from '../src/fold/walk.js'
import { single } from '../src/fold/feelings.js'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const root = fileURLToPath(new URL('../', import.meta.url))
assert(inProject(root), '测试临时目录需要位于项目内')
const tmp = path.join(root, '_render-temp')
for (const name of ['TEMP', 'TMP', 'TMPDIR']) process.env[name] = tmp
fs.mkdirSync(tmp, { recursive: true })

const oldLoad = T.TextureLoader.prototype.load
let first
try {
  T.TextureLoader.prototype.load = function (_url, onLoad) {
    const texture = new T.Texture()
    onLoad?.(texture)
    return texture
  }
  const { elise, texturesReady } = await import('../src/midnight/elise.js')
  await texturesReady
  first = elise(new T.Group())
} finally {
  T.TextureLoader.prototype.load = oldLoad
}
const { body, joints, pose, p } = first
const { skinWeight: weights, skinIndex: indices, position, shut } = body.geometry.attributes
const { bones } = body.skeleton
const point = new T.Vector3()
const sampleVertex = (i) => body.getVertexPosition(i, point).applyMatrix4(body.matrixWorld)

assert(body.isSkinnedMesh)
assert.equal(bones.length, 23)
assert.equal(new Set(bones.map((b) => b.name)).size, 23)
for (const bone of bones) assert.equal(joints[bone.name], bone)
const state = (a) => [
  a.body.material.uniforms.blink.value,
  ...a.body.skeleton.bones.flatMap((b) => b.matrixWorld.elements),
]
const sample = (a, time, walk) => {
  a.pose(time, walk)
  a.p.updateMatrixWorld(true)
  return state(a)
}
const sides = ['left', 'right']
const sole = [[], []],
  hands = [null, null],
  targets = new Set()
let weightError = 0,
  lidCount = 0,
  maxBlinkDelta = 0
for (const a of [weights, indices, position, shut]) {
  assert.equal(a.count, position.count)
  assert(a.array.every(Number.isFinite))
}
assert.equal(weights.itemSize, 4)
assert.equal(indices.itemSize, 4)
for (let i = 0; i < position.count; i++) {
  let sum = 0
  for (let j = 0; j < 4; j++) {
    const w = weights.getComponent(i, j),
      n = indices.getComponent(i, j)
    assert(w >= 0 && w <= 1 && Number.isInteger(n) && n >= 0 && n < 23)
    sum += w
    if (!w) continue
    const id = bones[n].name
    targets.add(id)
    if (w === 1) {
      for (const [l, side] of sides.entries()) {
        if (id === side + 'Foot' && Math.abs(position.getY(i) + 2095) < 0.001) sole[l].push(i)
        if (id === side + 'Hand' && hands[l] === null) hands[l] = i
      }
    }
  }
  weightError = Math.max(weightError, Math.abs(sum - 1))
  const delta = point.fromBufferAttribute(shut, i).length()
  if (delta > 1e-5) {
    lidCount++
    maxBlinkDelta = Math.max(maxBlinkDelta, delta)
  }
}
assert(weightError < 1e-6)
assert.deepEqual(targets, new Set(bones.map((b) => b.name)))
assert(lidCount > 0 && maxBlinkDelta > 1)
assert(sole.every((v) => v.length >= 6) && hands.every((v) => v !== null))
assert.match(body.material.vertexShader, /blink\s*\*\s*shut/)

const repeat = sample(first, 2.713, 0.68)
let maxContactError = 0,
  blinkPeak = 0,
  blinks = 0,
  closed = false,
  maxNormError = 0
const frames = 600
const stats = []
for (const walk of [0, 0.4, 1]) {
  const handBox = sides.map(() => new T.Box3())
  const swingPeak = [0, 0],
    supportFrames = [0, 0],
    swingFrames = [0, 0]
  const reference = sides.map((side) => joints[side + 'Hand'].quaternion.clone())
  const wristRange = [0, 0]
  for (let frame = 0; frame < frames; frame++) {
    const time = frame / 60
    pose(time, walk)
    p.updateMatrixWorld(true)
    const blink = body.material.uniforms.blink.value
    assert(blink >= 0 && blink <= 1)
    if (blink > 0.8 && !closed) blinks++
    closed = blink > 0.8
    blinkPeak = Math.max(blinkPeak, blink)
    for (const bone of bones) {
      assert(bone.matrixWorld.elements.every(Number.isFinite))
      maxNormError = Math.max(maxNormError, Math.abs(bone.quaternion.length() - 1))
    }
    for (let j = 0; j < 2; j++) {
      const wrist = joints[sides[j] + 'Hand'].quaternion
      if (!frame) reference[j].copy(wrist)
      wristRange[j] = Math.max(wristRange[j], wrist.angleTo(reference[j]))
      handBox[j].expandByPoint(sampleVertex(hands[j]))
      // Sample both heel and forefoot on the transformed mesh, not just the ankle pivot.
      // This checks vertical ground contact on the flat rig stage, not street traversal.
      const heights = sole[j].map((i) => sampleVertex(i).y)
      const low = Math.min(...heights),
        high = Math.max(...heights)
      assert(low >= -1e-5, 'Sole below stage')
      const phase = (time * 1.12 + j * 0.5) % 1
      if (!walk || phase < 0.5) {
        supportFrames[j]++
        maxContactError = Math.max(maxContactError, Math.abs(low), Math.abs(high))
      } else {
        swingFrames[j]++
        swingPeak[j] = Math.max(swingPeak[j], low)
      }
    }
  }
  const handTravel = handBox.map((box) => box.getSize(point).length())
  assert(handTravel.every((v) => v > 0.015) && wristRange.every((v) => v > 0.003))
  assert(supportFrames.every((n) => n > frames * 0.4))
  if (walk) {
    assert(swingFrames.every((n) => n > frames * 0.4))
    assert(
      swingPeak.every((v) => v > 0.04 * walk),
      'Both feet should clear the ground',
    )
  }
  stats.push({ walk, swingPeak, handTravel, wristRange })
}
assert(maxContactError < 1e-5 && maxNormError < 1e-5)
assert(blinkPeak > 0.9 && blinks >= 6)
const after = sample(first, 2.713, 0.68)
const drift = Math.max(...after.map((n, i) => Math.abs(n - repeat[i])))
assert(drift < 1e-7, 'Revisiting an animation sample changed the pose')

// Play through a full revolution and compare actual supporting sole vertices
// at 120 Hz. Continuity must include the seam and changes in the walk speed.
const expr = body.geometry.attributes.expression
assert(expr.count === position.count && expr.itemSize === 4)
const mouth = [],
  brows = []
for (let i = 0; i < expr.count; i++) {
  if (Math.hypot(expr.getX(i), expr.getY(i), expr.getZ(i)) > 0.01) (expr.getW(i) ? mouth : brows).push(i)
}
assert(mouth.length > 101 && brows.length > 36)
p.scale.multiplyScalar(figureScale)
let planted = 0,
  slide = 0,
  normalError = 0,
  prev,
  minRadius = 100,
  maxRadius = 0
const checks = 3600
let travel = 0
for (let i = 0; i < checks; i++) {
  const t = i / 120
  const speedFactor = speed(single(Math.floor(i / 300) % 12))
  travel += speedFactor / 120
  const { point, cycles } = onDial(first, t, travel, 1)
  p.updateMatrixWorld(true)
  assert(Math.abs(Math.hypot(point.x, point.z) - radius) < 0.00001)
  const index = cycles % 1 < 0.5 ? 0 : 1
  const coords = sole[index].map((j) => sampleVertex(j).clone())
  for (let j = 0; j < coords.length; j++) {
    const foot = coords[j],
      r = Math.hypot(foot.x, foot.z)
    normalError = Math.max(normalError, Math.abs(foot.y - surfaceHeight))
    minRadius = Math.min(minRadius, r)
    maxRadius = Math.max(maxRadius, r)
    if (prev?.index === index) {
      slide = Math.max(slide, prev.coords[j].distanceTo(foot))
      planted++
    }
  }
  prev = { index, coords }
}
const start = onDial(first, 0, 0, 1).point.clone(),
  end = onDial(first, 0, (Math.PI * 2) / pace, 1).point.clone()
assert(start.distanceTo(end) < 1e-7)
console.log({
  mouth: mouth.length,
  brows: brows.length,
  checks,
  planted,
  slide,
  normalError,
  minRadius,
  maxRadius,
})
assert(minRadius > 1.25 && maxRadius < 2.71)
assert(planted > 5000 && slide < 0.00001 && normalError < 0.00001)
console.log('PASS', {
  figures: 1,
  bones: bones.length,
  vertices: position.count,
  triangles: body.geometry.index.count / 3,
  weightError,
  frames: frames * stats.length,
  checks,
  maxContactError,
  maxNormError,
  blinkPeak,
  blinks,
  lidCount,
  drift,
})
