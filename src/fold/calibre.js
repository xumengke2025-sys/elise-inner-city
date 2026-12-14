import { T, PI, TAU, group } from '../atelier.js'
import { Paper, ink, rose, gold, leaf, red, ivory, wine, xy } from './paper.js'

// Engraved enamel is bound to the end of the articulated chain. Hands and
// jewel use the same depth convention as the skinned costume.
function enamel() {
  const dial = document.createElement('canvas')
  dial.width = dial.height = 1024
  const c = dial.getContext('2d')
  c.translate(512, 512)
  function ring(r, col, w) {
    c.strokeStyle = col
    c.lineWidth = w
    c.beginPath()
    c.arc(0, 0, r, 0, TAU)
    c.stroke()
  }
  const ivory = c.createRadialGradient(-66, -88, 120, 0, 0, 590)
  ivory.addColorStop(0, '#fff8d4')
  ivory.addColorStop(0.7, '#f7d09a')
  ivory.addColorStop(1, '#a06534')
  c.fillStyle = ivory
  c.fillRect(-512, -512, 1024, 1024)
  for (const [r, col, w] of [
    [484, '#3e2425', 14],
    [454, '#9b5d28', 6],
    [421, '#845726', 4],
    [279, '#775534', 6],
    [270, '#b9813e', 3],
    [208, '#cc9a54', 4],
  ])
    ring(r, col, w)
  for (let i = 0; i < 60; i++) {
    c.save()
    c.rotate((TAU * i) / 60)
    c.fillStyle = i % 5 ? '#6c4830' : '#96291f'
    c.fillRect(i % 5 ? -3 : -6, -450, i % 5 ? 6 : 12, i % 5 ? 17 : 28)
    c.restore()
  }
  for (let i = 0; i < 12; i++) {
    c.save()
    c.rotate((TAU * i) / 12)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 131px Georgia, serif'
    c.fillStyle = i === 0 ? '#a02021' : '#311c22'
    c.scale(0.73, 1)
    c.fillText(['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'][i], 0, -344)
    c.restore()
  }
  for (let i = 0; i < 16; i++) {
    c.save()
    c.rotate((i * PI) / 8)
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(31, -65)
    c.lineTo(0, i % 2 ? -136 : i % 4 ? -190 : -249)
    c.fillStyle = i % 2 ? '#e8b35d' : '#c5803a'
    c.fill()
    c.lineTo(-31, -65)
    c.lineTo(0, 0)
    c.strokeStyle = '#c8863b'
    c.stroke()
    c.restore()
  }
  const texture = new T.CanvasTexture(dial)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 6
  return texture
}
export function calibre(bone, rider) {
  const face = group(bone, 0, -232, 22)
  const map = enamel()
  const needle = (geometry, enamel = false) => {
    const mat = new T.ShaderMaterial({
      uniforms: { dial: { value: map }, rider },
      side: T.DoubleSide,
      vertexColors: !enamel,
      vertexShader:
        'uniform float rider;varying vec3 dye;varying vec2 p;void main(){p=uv;dye=' +
        (enamel ? 'vec3(1.)' : 'color') +
        ';gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=mix(gl_Position.z,-gl_Position.w,.2*rider);}',
      fragmentShader:
        'uniform float rider;uniform sampler2D dial;varying vec3 dye;varying vec2 p;void main(){vec3 col=' +
        (enamel ? 'texture2D(dial,p).rgb' : 'dye') +
        ';gl_FragColor=vec4(col.r,mix(col.g,-1.-col.g,rider),col.b,1.);}',
    })
    const m = new T.Mesh(geometry, mat)
    face.add(m)
    return m
  }
  needle(new T.CircleGeometry(36.75, 80), true)
  const rim = new Paper()
  rim.ring(ink, 0, 0, -0.4, 42.7, 1.76)
  rim.ring(0x9b5a1d, 0, 0, 0, 40, 2.51)
  rim.ring(gold, 0, 0, 0.8, 40, 1.993)
  rim.ring(ivory, 0, 0, 1.8, 41.21, 0.473)
  rim.ring(gold, 0, 0, 0.2, 36.3, 0.798)
  rim.ring(leaf, 0, 0, 0.5, 38.74, 0.86)
  rim.cyl(ink, 0, 0, 4.9, 4.68, 1, 1, 22, xy)
  rim.cyl(leaf, 0, 0, 5.5, 3.952, 1, 1, 22, xy)
  rim.cyl(wine, 0, 0, 6.24, 2.652, 1, 1, 22, xy)
  rim.star(ivory, -0.82, 0.72, 6.83, 1.29)
  needle(rim.geo())
  const hands = []
  for (let j = 0; j < 3; j++) {
    const p = new Paper()
    const L = [20, 28, 32][j],
      a = j === 2 ? 0.758 : 1.24,
      C = j === 2 ? red : ink
    p.box(C, 0, L * 0.41, 0, a * 1.47, L * 1.124, 0.29)
    p.kite(C, 0, L * 0.852, 0, a * 1.793, L * 0.236)
    p.kite(j === 2 ? gold : leaf, 0, L * 0.801, 0.242, a * 0.691, L * 0.117)
    p.ring(C, 0, -L * 0.222, 0.11, a * 1.435, a * 0.54)
    const h = needle(p.geo())
    h.position.z = 1.12 + j * 1.11
    hands.push(h)
  }
  return (t, w) => {
    const a = w.rush * 1.38 * Math.sin(5.1 * t) + w.rage * 0.19 * Math.sin(8 * t)
    const beat = 2 * t
    const step = Math.min(1, (beat % 1) * 5.1)
    hands[0].rotation.z = 1.02 - 0.004 * t + a * 0.128
    hands[1].rotation.z = -0.77 - 0.052 * t + a * 0.537
    hands[2].rotation.z = (-TAU / 60) * (Math.floor(beat) + step * step * (3 - 2 * step)) + a
  }
}
