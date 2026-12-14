import { visage, hair } from './visage.js'
import { tricorne } from './tricorne.js'
import { coat, arms } from './habit.js'
import { boot } from './shoes.js'
import { rig, skin } from './rig.js'
import { T, group, v, PI, TAU } from '../atelier.js'

// Projection reference is the user's 1440×850 concept sheet. Model units below are
// sheet pixels, Y down. Surface volume, joint centres and unseen views are authored here.
const ink = 0x100e0f,
  red = 0xc02111,
  vermilion = 0xe72e13,
  wine = 0x631313,
  ivory = 0xffebc5,
  teal = 0x103e3b,
  sea = 0x092723,
  gold = 0xe9ac4f
const loader = new T.TextureLoader()
let resolveFace, resolveCoat
export const texturesReady = Promise.all([
  new Promise((resolve) => {
    resolveFace = resolve
  }),
  new Promise((resolve) => {
    resolveCoat = resolve
  }),
])
const portrait = loader.load('MODEL_TEXTURE', resolveFace)
const silhouette = loader.load('TAILOR_TEXTURE', resolveCoat)
for (const texture of [portrait, silhouette]) {
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 8
}
const paint = new T.ShaderMaterial({
  uniforms: {
    etching: { value: portrait },
    cloth: { value: silhouette },
    blink: { value: 0 },
    feeling: { value: new T.Vector2() },
    rider: { value: 1 },
  },
  side: T.DoubleSide,
  vertexColors: true,
  vertexShader: `
 #include <skinning_pars_vertex>
 varying vec2 tex; varying vec3 dye; varying vec3 norm;
 attribute vec3 shut;
 attribute vec4 expression;
 uniform vec2 feeling;uniform float rider;
 uniform float blink;
 void main(){
  vec3 transformed=position+blink*shut+expression.xyz*mix(feeling.x,feeling.y,expression.w);
  vec3 objectNormal=normal;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  tex=uv; norm=normalMatrix*objectNormal; dye=color;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);
  #ifdef FOLLOW_ELISE
   // Reserve the front of the depth buffer for the walking figure. A near
   // ornament cannot cut into her silhouette, even when the camera orbits.
   // The affine remap keeps depth ordering between her own triangles.
   gl_Position.z = mix(gl_Position.z, -gl_Position.w, .2*rider);
  #endif
 }`,
  fragmentShader: `uniform float rider;uniform sampler2D etching,cloth;varying vec2 tex;varying vec3 dye;varying vec3 norm;
 void main(){
 vec3 n=normalize(norm);
 float l=dot(n,normalize(vec3(-.54,.77,.46)));
 float tone=mix(.50,1.,smoothstep(-.24,.17,l));
 if(dye.r>.74&&dye.g>.33)tone=mix(.92,1.,tone);
 vec3 p=dye*tone;
 if(tex.x>1.9)p=texture2D(cloth,tex-vec2(2.,0.)).rgb*mix(.75,1.,smoothstep(.0,.46,abs(n.z)));
 else if(tex.x>=-.01)p=texture2D(etching,tex).rgb*mix(.86,1.,smoothstep(.0,.28,abs(n.z)));
 if(tex.x<0.){
 float edge=1.-smoothstep(.035,.192,abs(n.z));
 float hatch=1.-smoothstep(.04,.13,abs(fract((gl_FragCoord.x*.77-gl_FragCoord.y)*.205)-.5));
 float shade=1.-smoothstep(-.22,.16,l);
 p*=1.-.69*edge-.23*hatch*shade;
 float cut=step(.89,fract((gl_FragCoord.x*.42+gl_FragCoord.y*.32)*.23));
 if(dye.r<.08&&dye.g>.02)p*=1.-.22*cut*shade;
 }
 // Negative green tags the hand-painted material for the final printing pass.
 gl_FragColor=vec4(p.r,mix(p.g,-1.-p.g,rider),p.b,1.);
 }`,
})
class Tailor {
  constructor() {
    this.pos = []
    this.uv = []
    this.rgb = []
    this.idx = []
  }
  pt(p, c) {
    const [x, y, z] = p
    this.pos.push(x, -y, z)
    if (c === null) this.uv.push(Math.max(0, x) / 1440, 1 - Math.max(0, Math.min(849, y)) / 850)
    else if (Array.isArray(c)) this.uv.push(2 + c[0] / 1024, 1 - c[1] / 1536)
    else this.uv.push(-1, -1)
    const color = new T.Color(Array.isArray(c) ? ink : (c ?? ink))
    this.rgb.push(color.r, color.g, color.b)
    return this.pos.length / 3 - 1
  }
  patch(a, b, c, d) {
    this.idx.push(a, b, c, c, b, d)
  }
  // Loft a sequence of differently shaped and offset sections. A hand-drawn
  // profile can add local relief such as the tip of the nose or the cheekbone.
  loft(rows, front = null, back = ink, segments = 24, sculpt = null) {
    for (let half of [0, 1]) {
      let prev
      for (let j = 0; j < rows.length; j++) {
        const [y, left, right, cz, depth] = rows[j],
          ring = []
        for (let i = 0; i <= segments; i++) {
          const a = (PI * i) / segments,
            x = left + (right - left) * (0.5 - 0.5 * Math.cos(a))
          const curve = sculpt && !half ? Math.pow(Math.max(0, Math.sin(a)), 0.56) : Math.sin(a)
          const z = cz + (half ? -1 : 1) * curve * depth + (half || !sculpt ? 0 : sculpt(x, y) * curve)
          const col = half ? back : front
          const paint = typeof col === 'function' ? col(i, j) : col
          const index = this.pt([x, y, z], paint)
          ring.push(index)
          if (prev && i) {
            if (!half) this.patch(prev[i - 1], ring[i - 1], prev[i], ring[i])
            else this.patch(prev[i], ring[i], prev[i - 1], ring[i - 1])
          }
        }
        prev = ring
      }
    }
  }
  // Volumetric curved strands, tapered fingers and embroidery.
  tube(points, radii, c, steps = 7, alt = null) {
    const pts = points.map((p) => v(...p))
    let n = v(0, 0, 1),
      prev = null
    for (let j = 0; j < pts.length; j++) {
      const axis = pts[Math.min(j + 1, pts.length - 1)]
        .clone()
        .sub(pts[Math.max(j - 1, 0)])
        .normalize()
      if (Math.abs(n.dot(axis)) > 0.97) n.set(1, 0, 0)
      const b = axis.clone().cross(n).normalize()
      n = b.clone().cross(axis).normalize()
      const r = Array.isArray(radii) ? radii[j] : radii,
        ring = []
      for (let i = 0; i <= steps; i++) {
        const a = (i * TAU) / steps
        const p = pts[j]
          .clone()
          .addScaledVector(n, r * Math.cos(a))
          .addScaledVector(b, r * Math.sin(a))
        ring.push(this.pt(p.toArray(), alt !== null && (i === 2 || i === 3) ? alt : c))
        if (prev && i) this.patch(prev[i - 1], ring[i - 1], prev[i], ring[i])
      }
      prev = ring
    }
  }
  facet(points, z, d, c = null, side = ink) {
    const contour = points.map(([x, y]) => new T.Vector2(x, y))
    const faces = T.ShapeUtils.triangulateShape(contour, [])
    const layers = [[], [], []]
    for (const [x, y, h] of points) {
      const a = h ?? (typeof z === 'function' ? z(x, y) : z)
      layers[0].push(this.pt([x, y, a], typeof c === 'function' ? c(x, y) : c))
      layers[1].push(this.pt([x, y, a], side))
      layers[2].push(this.pt([x, y, a - d], side))
    }
    for (const [a, b, c] of faces) {
      this.idx.push(layers[0][a], layers[0][c], layers[0][b], layers[2][a], layers[2][b], layers[2][c])
    }
    for (let i = 0; i < points.length; i++) {
      const j = (i + 1) % points.length
      this.patch(layers[1][i], layers[1][j], layers[2][i], layers[2][j])
    }
  }
  ring(x, y, z, r, t, c, ratio = 1, angle = 0, n = 32) {
    const pts = []
    for (let i = 0; i <= n; i++) {
      const a = (i * TAU) / n,
        dx = r * Math.cos(a),
        dy = r * Math.sin(a) * ratio
      pts.push([
        x + dx * Math.cos(angle) - dy * Math.sin(angle),
        y + dx * Math.sin(angle) + dy * Math.cos(angle),
        z,
      ])
    }
    this.tube(pts, t, c, 5)
  }
  disk(x, y, z, r, c, d = 5, n = 32) {
    this.facet(
      Array.from({ length: n }, (_, i) => [x + r * Math.sin((TAU * i) / n), y + r * Math.cos((TAU * i) / n)]),
      z,
      d,
      c,
    )
  }
  star(x, y, z, r, c = gold) {
    this.facet(
      Array.from({ length: 16 }, (_, i) => {
        const a = (i * PI) / 8,
          s = i % 2 ? r * 0.14 : i % 4 ? r * 0.58 : r
        return [x + s * Math.cos(a), y + s * Math.sin(a)]
      }),
      z,
      1,
      c,
      c,
    )
  }
  finish() {
    const g = new T.BufferGeometry()
    for (const [name, data, size] of [
      ['position', this.pos, 3],
      ['color', this.rgb, 3],
      ['uv', this.uv, 2],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(data, size))
    g.setIndex(this.idx)
    g.computeVertexNormals()
    return g
  }
}
function pendulum(k) {
  k.tube(
    [
      [681, 810, 104],
      [659, 838, 90],
      [613, 849, 86],
      [564, 847, 71],
      [511, 872, 51],
      [450, 848, 73],
    ],
    3.45,
    red,
  )
  k.tube(
    [
      [685, 539, 118],
      [685, 699, 120],
    ],
    2.8,
    ink,
  )
  for (let i = 0; i < 14; i++) {
    const r = i % 2 ? 2 : 3.59,
      ratio = i % 2 ? 3.7 : 2.34
    k.ring(685, 544 + i * 10.89, 129, r, 2.35, ink, ratio, 0, 10)
    k.ring(685, 544 + i * 10.89, 132, r, 1.0, gold, ratio, 0, 10)
  }
  k.ring(686, 708, 129, 15, 4.6, ink)
  k.ring(686, 708, 132, 14, 2.4, gold)
  k.disk(686, 715, 136, 8, null, 8, 18)
  k.tube(
    [
      [686, 718, 127],
      [686, 733, 127],
    ],
    6,
    ink,
  )
  k.disk(685, 773, 139, 45, ink, 16, 54)
  k.disk(685, 773, 142, 43.8, null, 3, 48)
  k.ring(685, 773, 142, 38, 2, gold)
  k.ring(685, 773, 121, 34, 2, gold)
  k.star(685, 773, 120, 28)
}
function insect(k) {
  k.facet(
    [
      [715, 441],
      [724, 410],
      [739, 389],
      [754, 380],
      [758, 421],
      [750, 430],
      [764, 433],
      [767, 447],
      [756, 459],
      [740, 455],
    ],
    118,
    3,
    null,
    ink,
  )
  k.tube(
    [
      [720, 450, 117],
      [709, 439, 117],
      [700, 409, 117],
    ],
    [3, 2, 0.7],
    ink,
    5,
  )
  k.tube(
    [
      [710, 444, 117],
      [691, 414, 117],
    ],
    [1.4, 0.7],
    ink,
  )
  k.tube(
    [
      [720, 459, 117],
      [721, 445, 117],
      [742, 456, 117],
    ],
    [1.3, 3, 1],
    ink,
  )
}
function silk(k) {
  // Scroll a ribbon along the spine of each scarf end. The two edges change
  // elevation and depth independently so the folds are visible in profile.
  function streamer(points) {
    const curve = new T.CatmullRomCurve3(points.map((p) => v(...p)))
    let prev
    for (let j = 0; j <= 42; j++) {
      const t = j / 42,
        p = curve.getPoint(t),
        a = curve.getTangent(t),
        twist = Math.sin(t * 7) * 0.65 + 0.22
      const edge = v(a.y, -a.x, 0).normalize().applyAxisAngle(a, twist)
      const n = a.clone().cross(edge).normalize()
      const size = Math.pow(Math.sin(Math.PI * t), 0.62) * 73 + 8 * (1 - t) + 1
      const ring = []
      for (let i = 0; i <= 14; i++) {
        const u = (TAU * i) / 14,
          f = Math.cos(u)
        const q = p
          .clone()
          .addScaledVector(edge, f * size)
          .addScaledVector(n, 4 * Math.sin(u) + size * 0.23 * Math.sin(4 * f + 8 * t))
        const col =
          i === 0 || i === 7 || i === 14
            ? wine
            : i < 7
              ? i === 2
                ? 0x6b0d05
                : i === 5
                  ? vermilion
                  : red
              : i === 9
                ? 0x8b1008
                : 0xc61d0d
        ring.push(k.pt(q.toArray(), col))
        if (prev && i) k.patch(prev[i - 1], ring[i - 1], prev[i], ring[i])
      }
      prev = ring
    }
  }
  streamer([
    [349, 493, -71],
    [257, 554, -110],
    [101, 589, -147],
    [-89, 496, -269],
    [-255, 421, -393],
    [-398, 173, -550],
  ])
  streamer([
    [344, 509, -78],
    [270, 597, -118],
    [136, 688, -259],
    [-67, 740, -370],
    [-168, 906, -377],
    [-327, 978, -483],
  ])
  k.tube(
    [
      [345, 484, -73],
      [317, 509, -93],
      [301, 552, -111],
      [276, 570, -125],
    ],
    [19, 42, 31, 15],
    red,
    12,
    wine,
  )
}
function tails(k) {
  // A continuous basque around the hips, under the two pleated points.
  k.loft(
    [
      [902, 277, 486, -4, 102],
      [937, 263, 514, -4, 127],
      [963, 246, 529, -9, 149],
      [984, 240, 532, -8, 159],
      [1014, 238, 536, -8, 152],
      [1044, 239, 535, -5, 143],
    ],
    ink,
    ink,
    30,
  )

  for (const s of [-1, 1]) {
    const x = 387 + s * 116
    k.facet(
      [
        [x - s * 62, 841, -63],
        [x + s * 72, 971, -161],
        [x + s * 166, 1115, -266],
        [x + s * (s < 0 ? 380 : 66), s < 0 ? 1504 : 1301, -416],
        [x + s * 57, 1198, -261],
        [x + s * 28, 1246, -320],
        [x - s * 56, 1024, -82],
      ],
      0,
      10,
      ink,
    )
  }
  // Cut the longer left swallowtail from the full-length costume sheet.
  // Its upper seam wraps toward the hip and the two tips spread behind the knees.
  const pos = (u, v) => [388 + 1.58 * (u - 450), 860 + 1.39 * (v - 470)]
  const mapCloth = (x, y) => [(x - 388) / 1.58 + 450, (y - 860) / 1.39 + 470]
  const fold = (x, y) => 119 - (y - 860) * 0.46 + (x - 388) * 0.22
  const shape = [
    [447, 459],
    [425, 516],
    [366, 600],
    [306, 680],
    [248, 761],
    [207, 815],
    [171, 866],
    [139, 925],
    [105, 980],
    [77, 1044],
    [96, 947],
    [131, 849],
    [162, 769],
    [188, 705],
    [82, 737],
    [28, 769],
    [89, 704],
    [152, 654],
    [238, 601],
    [319, 533],
    [393, 496],
  ]
  const pts = shape.map(([x, y]) => pos(x, y))
  k.facet(pts, fold, 17, mapCloth, sea)
  k.tube(
    pts.slice(0, 10).map(([x, y]) => [x, y, fold(x, y) + 1]),
    2.7,
    gold,
  )
  const right = [
    [475, 485],
    [504, 544],
    [526, 602],
    [511, 648],
    [497, 693],
    [486, 707],
    [504, 608],
    [479, 560],
    [457, 534],
  ]
  k.facet(
    right.map(([x, y]) => pos(x, y)),
    fold,
    21,
    mapCloth,
    sea,
  )
  k.tube(
    [
      [417, 856, 122],
      [419, 896, 133],
      [393, 939, 138],
      [365, 906, 135],
    ],
    [3, 4, 4, 2],
    gold,
  )
  k.facet(
    [
      [302, 875, 88],
      [397, 977, 89],
      [490, 898, 87],
      [516, 995, 88],
      [476, 1111, 47],
      [389, 1015, 113],
      [305, 1091, 69],
      [270, 992, 41],
    ],
    0,
    6,
    ink,
  )
}
function leg(k, s) {
  const start = k.pos.length
  const x = 388 + s * 58,
    knee = x - 85,
    ankle = x + (s < 0 ? -222 : 5)
  const rows = [
    [944, x, 41],
    [993, x, 57],
    [1122, x - 34, 55],
    [1297, knee + 17, 41],
    [1413, knee, 29],
    [1451, knee, 34],
    [1563, knee + (ankle - knee) * 0.28, 44],
    [1670, knee + (ankle - knee) * 0.58, 34],
    [1820, ankle - s * 14, 24],
    [1904, ankle, 23],
  ]
  const rings = rows.map(([y, x, r]) => [y, x - r, x + r, 0, r * 0.91])
  const stripe = (i) => (i % 8 < 4 ? ivory : ink)
  k.loft(rings, stripe, stripe, 20)
  if (s < 0) {
    for (let j = 0; j < 6; j++) {
      const a = 1448 + 78 * j
      const section = (y) => {
        const i = rows.findIndex((r) => r[0] >= y)
        const [a, x, r] = rows[i - 1],
          [b, X, R] = rows[i],
          f = (y - a) / (b - a),
          w = r + (R - r) * f + 1.8,
          u = x + (X - x) * f
        return [y, u - w, u + w, 0, w * 0.937]
      }
      k.loft([section(a), section(a + 37)], ink, ink, 16)
      if (j < 5) k.loft([section(a + 37), section(a + 78)], ivory, ivory, 16)
    }
  }
  boot(k, s, ankle)
  for (let i = start; i < k.pos.length; i += 3)
    k.pos[i + 2] -= s * Math.max(0, Math.min(89, (-k.pos[i + 1] - 975) * 0.091))
}
let pattern
function sew() {
  const k = new Tailor(),
    parts = []
  function build(id, fn) {
    const start = k.pos.length / 3
    fn(k)
    for (let i = start * 3; i < k.pos.length; i += 3) {
      const x = k.pos[i],
        y = -k.pos[i + 1]
      if (id === 'leftUpper' || id === 'chain' || id === 'butterfly')
        k.pos[i + 2] += Math.min(202, Math.max(0, (x - 462) * 1.04))
      if (id === 'rightUpper') k.pos[i + 2] += Math.min(80, Math.max(0, (y - 537) * 0.19))
      if (id === 'hair' && y < 258) {
        const f = Math.min(1, (258 - y) / 46)
        k.pos[i] = x + (393 - x) * f * 0.224
        k.pos[i + 2] *= 1 - f * 0.28
      }
    }
    parts.push([id, start, k.pos.length / 3])
  }
  build('head', visage)
  build('hair', hair)
  build('hat', tricorne)
  build('spine', coat)
  build('rightUpper', (k) => arms(k, -1))
  build('leftUpper', (k) => arms(k, 1))
  build('scarf', silk)
  build('train', tails)
  build('chain', pendulum)
  build('butterfly', insect)
  build('rightThigh', (k) => leg(k, -1))
  build('leftThigh', (k) => leg(k, 1))
  const g = k.finish()
  const lids = new Float32Array(k.pos.length)
  for (const [i, p] of Object.entries(k.blinks)) lids.set(p, 3 * i)
  g.setAttribute('shut', new T.BufferAttribute(lids, 3))
  const expressions = new Float32Array((k.pos.length / 3) * 4)
  for (const [i, p] of Object.entries(k.features)) expressions.set(p, 4 * i)
  g.setAttribute('expression', new T.BufferAttribute(expressions, 4))
  return skin(g, parts)
}
export function elise(parent) {
  if (!pattern) pattern = sew()
  const material = paint.clone()
  material.uniforms.etching.value = portrait
  material.uniforms.cloth.value = silhouette
  return rig(parent, pattern, material)
}
