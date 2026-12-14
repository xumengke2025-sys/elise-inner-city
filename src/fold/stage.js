import { T, PI, TAU, group, v, clamp, mix } from '../atelier.js'
import { elise, texturesReady } from '../midnight/elise.js'
import { onDial, figureScale } from './walk.js'
import { calibre } from './calibre.js'
import { floor } from './watch.js'
import { city } from './city.js'
import { lensFor } from './lens.js'
import { state, phase } from './feelings.js'
import { theatre } from './theatre.js'

export function stage(canvas, record = false) {
  const lens = lensFor(canvas, record)
  const root = group(lens.scene),
    paperTown = group(root),
    town = city(paperTown)
  const actor = elise(root)
  const global = figureScale,
    pocket = calibre(actor.joints.chain, actor.body.material.uniforms.rider)
  actor.p.scale.multiplyScalar(global)
  actor.body.castShadow = true
  actor.body.material.defines.FOLLOW_ELISE = 1
  const effects = theatre(paperTown, town)
  const camera = new T.PerspectiveCamera(30, 1, 0.086, 320)
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1.18, 0.896).rotateX(-PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec2 p;void main(){p=(uv-.5)*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 p;void main(){gl_FragColor=vec4(.045,.013,.04,.53*pow(max(0.,1.-dot(p,p)),1.5));}',
    }),
  )
  root.add(shadow)
  let w = 0,
    h = 0,
    aspect = 1
  function resize(width = innerWidth, height = innerHeight, quality = 0) {
    w = width
    h = height
    aspect = w / h
    const compact = Math.min(w, h) < 540
    const d =
      quality ||
      Math.min(2, Math.max(1, devicePixelRatio * 1.11), Math.sqrt((compact ? 1350e3 : 2720e3) / (w * h)))
    lens.resize(Math.round(w * d), Math.round(h * d), !record && compact && devicePixelRatio > 1.6)
    camera.aspect = aspect
  }
  resize()
  let last
  function draw(t, weights, V = {}) {
    const mood = state(weights)
    actor.p.visible = shadow.visible = !V.noCharacter
    paperTown.visible = !V.noCity
    const { apart, bloom, still, tide, fear, rage, dawn, love, free, lift, rush, past } = mood
    const narrow = aspect <= 1.24
    const travel = V.travel ?? t
    const { point, phi, yaw } = onDial(actor, t, travel, V.rest ? 0 : (V.walk ?? 1))
    const hNeck = actor.joints.neck
    hNeck.rotation.z += 0.128 * (apart + tide + fear) - 0.082 * (bloom + lift + dawn)
    actor.joints.spine.rotation.z += 0.048 * (tide + fear + apart)
    const { feeling, blink } = actor.body.material.uniforms
    feeling.value.set(
      0.86 * tide + 0.95 * fear + 0.76 * apart + 0.46 * past + 0.54 * rush - 0.32 * rage - 0.08 * bloom,
      tide +
        0.92 * fear +
        0.874 * apart +
        0.67 * past +
        0.791 * rush +
        0.81 * rage +
        0.22 * still +
        0.189 * free,
    )
    blink.value +=
      (1 - blink.value) * (0.24 * tide + 0.147 * apart + 0.08 * past + 0.177 * rage + 0.054 * love)
    actor.joints.head.rotation.z +=
      0.107 * rage - 0.187 * tide - 0.165 * apart - 0.12 * past - 0.104 * fear + 0.146 * lift + 0.09 * dawn
    actor.joints.leftUpper.rotation.z +=
      0.079 * lift + 0.082 * bloom - 0.113 * tide - 0.167 * apart - 0.139 * past
    actor.joints.scarf.rotation.y += 0.21 * rage * Math.sin(t * 6) + 0.124 * dawn
    actor.body.material.uniforms.rider.value = V.natural ? 0 : 1
    pocket(t, mood)
    actor.p.updateMatrixWorld(true)
    shadow.position.copy(point)
    shadow.position.y += 0.011
    shadow.rotation.y = yaw
    town.step(t, mood, V.open ?? 1)
    if (V.track) town.marks = {}
    effects.step(t, mood, V)
    const closeUp = V.near ?? 0
    const viewHeight =
      V.span ??
      Math.max(
        25.8 +
          9.58 * bloom +
          12.84 * apart +
          7.32 * lift +
          7.35 * dawn +
          3.18 * rage -
          2.36 * fear +
          2.12 * tide +
          4.36 * love -
          0.73 * free +
          7.813 * past +
          3.4 * rush,
        (30.7 +
          14.61 * apart +
          10.84 * bloom +
          31.3 * dawn +
          9.8 * rage +
          1.68 * free +
          3.4 * love -
          5 * fear +
          11 * past +
          7.01 * rush +
          6.53 * lift +
          4.02 * tide) /
          aspect,
      )
    const H =
      (V.zoom || 1) *
      Math.exp(mix(Math.log(viewHeight), Math.log(V.bust || Math.max(2.64, 2.42 / aspect)), closeUp))
    const angle =
      (V.turn || 0) +
      mix(V.az ?? (0.119 + 0.072 * Math.sin(0.168 * t)) * (1 - apart), phi + 0.721 - (V.wrap || 0), closeUp)
    const alt =
      (V.pitch || 0) +
      mix(
        V.el ??
          0.395 +
            0.024 * bloom +
            0.268 * apart +
            0.128 * fear +
            0.086 * free +
            0.012 * still +
            (narrow ? 0.146 : 0),
        0.085,
        closeUp,
      )
    const cx = V.cx ?? (narrow ? 0.5 : 0.573)
    const cy = V.cy ?? (narrow ? 0.452 : 0.451)
    const target = v(
      ...(V.aim || [
        0,
        1.76 +
          2.42 * lift -
          0.44 * apart +
          1.54 * fear +
          1.35 * dawn +
          1.46 * love -
          0.84 * tide -
          1.36 * past -
          0.56 * free -
          0.87 * bloom,
        0,
      ]),
    )
    target.lerp(point.clone().add(v(0, V.look ?? 1.78, 0)), closeUp)
    if (V.track) {
      const anchor = V.track === 'tower' ? town.clock.hands[0] : actor.joints[V.track]
      const relative = V.detail || (V.track === 'chain' ? [0, -232, 20] : [0, 0, 0])
      const object = anchor
        ? anchor.localToWorld(v(...relative))
        : town.marks[V.track]
          ? v(...town.marks[V.track])
          : null
      if (!object) throw Error('Missing focus mark ' + V.track)
      target.lerp(object, V.trackWeight ?? 1)
      target.add(v(...(V.offset || [0, 0, 0])))
    }
    const fov = V.fov ?? 30
    const distance = H / (2 * Math.tan((fov * PI) / 360))
    const eye = v(Math.sin(angle) * Math.cos(alt), Math.sin(alt), Math.cos(angle) * Math.cos(alt))
    camera.fov = fov
    camera.position.copy(eye).multiplyScalar(distance).add(target)
    camera.up.set(0, 1, 0)
    camera.clearViewOffset()
    camera.setViewOffset(w, h, w * (0.5 - cx), h * (0.5 - cy), w, h)
    camera.lookAt(target)
    camera.rotateZ(V.roll || 0)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld(true)
    const view = {
      matte: V.matte,
      cut: V.cut,
      sharp: V.sharp,
      angle,
      alt,
      focus: distance + (V.focusBias || 0),
      closeUp,
      radius: V.sun ?? (narrow ? 0.77 : 1.135),
      exposure: V.exposure ?? 1,
      ax: V.sunX ?? cx - 0.047,
      ay: V.sunY ?? 1 - cy + 0.035,
    }
    lens.draw(camera, t, mood, view)
    last = { H, point: point.toArray(), aim: target.toArray(), angle, alt }
  }
  function inspect() {
    let figures = 0
    root.traverse((o) => {
      if (o.isSkinnedMesh) figures++
    })
    return {
      ...last,
      figures,
      bones: actor.body.skeleton.bones.length,
      sectors: town.snapshots(),
      ...lens.stats(),
    }
  }
  return { draw, ready: texturesReady, resize, inspect, camera }
}
