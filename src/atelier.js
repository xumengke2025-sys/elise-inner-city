import * as T from 'three'
export { T }
export const PI = Math.PI,
  TAU = PI * 2,
  v = (...a) => new T.Vector3(...a),
  clamp = (a, b, c) => Math.max(b, Math.min(c, a)),
  mix = (a, b, t) => a + (b - a) * t
export const gold = 0xe5ac52,
  lightgold = 0xffdb86,
  limestone = 0xf2ddbc,
  marble = 0xffefd1,
  slate = 0x324356,
  dark = 0x203044,
  metal = 0x287577,
  copper = 0x4b9890,
  wood = 0x693f32,
  red = 0xad3832,
  glass = 0x254255
export function rng(s) {
  return (a = 0, b = 1) => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return mix(a, b, s / 4294967296)
  }
}
export const pick = (r, arr) => arr[Math.floor(r(0, arr.length))]
export const tint = (c, k) => new T.Color(c).multiplyScalar(k).getHex()
export const group = (parent, x = 0, y = 0, z = 0) => {
  let g = new T.Group()
  parent?.add(g)
  g.position.set(x, y, z)
  return g
}
const geo = new Map()
function save(key, fn) {
  if (!geo.has(key)) geo.set(key, fn())
  return geo.get(key)
}
export function hip(a, b) {
  return save('hip' + a + ',' + b, () => {
    const pts = [],
      t = (x, y, z) => [x * 0.5, y * 0.5, z * 0.5]
    const l = [t(-1, -1, 1), t(1, -1, 1), t(1, -1, -1), t(-1, -1, -1)]
    const h = [t(-a, 1, b), t(a, 1, b), t(a, 1, -b), t(-a, 1, -b)]
    for (let i = 0; i < 4; i++) {
      let j = (i + 1) % 4
      pts.push(l[i], l[j], h[i], h[i], l[j], h[j])
    }
    pts.push(h[0], h[1], h[2], h[0], h[2], h[3], l[2], l[1], l[0], l[3], l[2], l[0])
    return facets(pts)
  })
}
export function facets(pts) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pts.flat(), 3))
  g.computeVertexNormals()
  return g
}
export const wallMat = new T.MeshLambertMaterial()
const tileMat = new T.MeshLambertMaterial()
tileMat.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'varying vec3 tile;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
tile=(instanceMatrix*vec4(position,1.)).xyz;`,
    )
  shader.fragmentShader =
    'varying vec3 tile;\n' +
    shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
vec3 face=abs(cross(dFdx(tile),dFdy(tile)));
float row=tile.y*5.;
float col=(face.x>face.z?tile.z:tile.x)*3.65+.5*mod(floor(row),2.);
float lip=fract(row)-.57*pow(fract(col)-.5,2.);
float detail=1.-smoothstep(.14,.78,max(fwidth(row),fwidth(col)));
float tone=fract(sin(dot(floor(vec2(col,row)),vec2(52.162,64.87)))*1779.);
float seam=smoothstep(.0,.08,lip)*smoothstep(.0,.067,fract(col));
diffuseColor.rgb*=mix(1.,.66+seam*.29+.14*tone+.21*(1.-smoothstep(.08,.3,lip)),detail);`,
    )
}
export const paneMat = new T.MeshLambertMaterial({ emissive: 0xffa044, emissiveIntensity: 0 })
const flat = new T.MeshBasicMaterial({ side: T.DoubleSide }),
  cloth = new T.MeshLambertMaterial({ side: T.DoubleSide })
const box = save('box', () => new T.BoxGeometry()),
  sph = save('ico', () => new T.IcosahedronGeometry(0.5, 0)),
  orb = save('ball', () => new T.SphereGeometry(0.5, 12, 8))
const temp = new T.Object3D(),
  col = new T.Color()
export class Kit {
  constructor() {
    this.m = new T.Matrix4()
    this.bins = new Map()
  }
  at(x, y, z, rot, fn, s = 1) {
    const prev = this.m
    temp.position.set(x, y, z)
    temp.scale.setScalar(s)
    if (Array.isArray(rot)) temp.rotation.set(...rot)
    else temp.rotation.set(0, rot, 0)
    temp.updateMatrix()
    this.m = prev.clone().multiply(temp.matrix)
    fn()
    this.m = prev
  }
  put(geo, c, x, y, z, w, h, d, rot = 0, mat = wallMat) {
    const key = geo.id + '-' + mat.id
    if (!this.bins.has(key)) this.bins.set(key, { geo, mat, items: [] })
    temp.position.set(x, y, z)
    temp.scale.set(w, h, d)
    if (rot.isQuaternion) temp.quaternion.copy(rot)
    else if (Array.isArray(rot)) temp.rotation.set(...rot)
    else temp.rotation.set(0, rot, 0)
    temp.updateMatrix()
    this.bins.get(key).items.push([this.m.clone().multiply(temp.matrix), c])
  }
  box(c, x, y, z, w, h, d, r, m) {
    this.put(box, c, x, y, z, w, h, d, r, m)
  }
  roof(c, x, y, z, w, h, d, a = 0.62, b = 0.5, r = 0) {
    this.put(hip(a, b), c, x, y, z, w, h, d, r, w > 2.3 && h > 0.37 && a < 1 ? tileMat : wallMat)
  }
  rock(c, x, y, z, w, h, d, r = 0) {
    this.put(sph, c, x, y, z, w, h, d, r)
  }
  ball(c, x, y, z, w, h = w, d = w, r = 0, m) {
    this.put(orb, c, x, y, z, w, h, d, r, m)
  }
  cyl(c, x, y, z, r, h, t = 1, n = 12, rot = 0, m) {
    const g = save('c' + n + '-' + t, () => new T.CylinderGeometry(t, 1, 1, n))
    this.put(g, c, x, y, z, r, h, r, rot, m)
  }
  rod(c, a, b, r, n = 6, m) {
    const p = v(...a),
      q = v(...b),
      dir = q.clone().sub(p),
      h = dir.length()
    if (h < 0.00001) return
    const rot = new T.Quaternion().setFromUnitVectors(v(0, 1, 0), dir.normalize())
    this.cyl(c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r, h, 1, n, rot, m)
  }
  ring(c, x, y, z, r, b = 0.04, rot = 0, m) {
    const g = save('ring' + (b / r).toFixed(3), () => new T.TorusGeometry(1, b / r, 5, 40))
    this.put(g, c, x, y, z, r, r, r, rot, m)
  }
  triangles(c, pts, m = cloth) {
    this.put(facets(pts), c, 0, 0, 0, 1, 1, 1, 0, m)
  }
  finish(parent, shadows = true) {
    const g = group(parent)
    for (const { geo, mat, items } of this.bins.values()) {
      const mesh = new T.InstancedMesh(geo, mat, items.length)
      let i = 0
      for (const [matrix, c] of items) {
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i++, col.set(c))
      }
      mesh.castShadow = shadows && mat !== flat && mat !== paneMat
      mesh.receiveShadow = shadows
      g.add(mesh)
    }
    this.bins.clear()
    return g
  }
}
export { flat, cloth }
export function canvasTex(w, h, paint) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  paint(el.getContext('2d'), w, h)
  const tex = new T.CanvasTexture(el)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
export function panel(p, tex, x, y, z, w, h, r = 0, lit = false) {
  let m = new (lit ? T.MeshBasicMaterial : T.MeshLambertMaterial)({
    map: tex,
    transparent: true,
    alphaTest: 0.18,
    side: T.DoubleSide,
  })
  let mesh = new T.Mesh(new T.PlaneGeometry(w, h), m)
  p.add(mesh)
  mesh.position.set(x, y, z)
  mesh.rotation.y = r
  return mesh
}
export function line(p, pts, c, r = 0.035, closed = false) {
  const curve = new T.CatmullRomCurve3(
    pts.map((a) => v(...a)),
    closed,
  )
  const mesh = new T.Mesh(
    new T.TubeGeometry(curve, Math.max(10, pts.length * 3), r, 5, closed),
    new T.MeshLambertMaterial({ color: c }),
  )
  p.add(mesh)
  return mesh
}
export function glowTexture() {
  return canvasTex(64, 64, (c) => {
    let f = c.createRadialGradient(32, 32, 1, 32, 32, 32)
    f.addColorStop(0, '#fff')
    f.addColorStop(0.18, '#ffdb9599')
    f.addColorStop(0.5, '#ffb64730')
    f.addColorStop(1, '#ffad4700')
    c.fillStyle = f
    c.fillRect(0, 0, 64, 64)
  })
}
