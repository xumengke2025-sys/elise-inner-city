import { T, Kit, group, v, PI, TAU } from '../atelier.js'

export const black = 0x151628,
  ink = 0x242337,
  slate = 0x174054,
  blue = 0x0e6375,
  jade = 0x299386,
  gold = 0xd69240,
  leaf = 0xffca68,
  brass = 0x875133,
  white = 0xfff0cb,
  cream = 0xe4be8b,
  peach = 0xe68d63,
  rose = 0xec5354,
  red = 0xc12431,
  wine = 0x741b2d,
  lamp = 0xffe7a7,
  ivory = 0xfffae8,
  mint = 0x8fcdbe
export const xy = [PI / 2, 0, 0]
export const swatch = {
  cutaway: { value: 0 },
  night: { value: 0.6 },
  time: { value: 0 },
  rise: { value: 0 },
  rush: { value: 0 },
  red: { value: 0 },
  fear: { value: 0 },
}
const surface = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
surface.shadowSide = T.DoubleSide
surface.onBeforeCompile = (shader) => {
  const vars = 'varying vec3 localPaper; varying float pigment;\n'
  shader.vertexShader =
    vars +
    'attribute float mark;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
    localPaper=position;
    pigment=mark;`,
    )
  Object.assign(shader.uniforms, swatch)
  shader.fragmentShader =
    vars +
    'uniform float cutaway,time,night,rush,rise,red,fear;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    // Windows, gilt cut edges and ribbed roof paper share one draw call.
    if(cutaway>0.0&&vViewPosition.z<cutaway){
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      if(vViewPosition.z+grain*.42<cutaway)discard;
    }
    vec3 inkColor=outgoingLight;
    if(pigment>3.5){
      inkColor=vColor.rgb*vec3(2.17,1.94,1.49);
    }else if(pigment>2.5){
      float tile=localPaper.y*12.;
      float keep=1.-smoothstep(.11,.65,fwidth(tile));
      float shingle=1.-smoothstep(.01,.135,fract(tile));
      inkColor*=1.-.28*keep*shingle;
    }else if(pigment>1.5){
      float shine=pow(max(0.,dot(normal,normalize(vec3(.6,.7,.43)))),3.);
      inkColor+=vColor.rgb*(.22+night*.31+shine*.65);
    }else if(pigment>.5){
      float wave=sin(localPaper.x*17.5+localPaper.y*8.2+localPaper.z*16.+time*(.41+3.*rush));
      float light=(.83+.17*wave)*(1.-.81*fear);
      inkColor=mix(vec3(.058,.067,.12),vec3(1.55,.79,.236),light*(.79+night*.52));
    }else{
      float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
      inkColor+=vColor.rgb*rim*.083;
    }
    outgoingLight=inkColor;
    #include <opaque_fragment>`,
    )
}
export function updatePaper(t, w, view) {
  swatch.cutaway.value =
    view.cut ?? Math.max(0, view.focus - 0.65) * Math.min(1, Math.max(0, (view.closeUp - 0.38) / 0.43))
  swatch.time.value = t
  for (const key of ['night', 'rush', 'fear']) swatch[key].value = w[key]
  swatch.rise.value = w.dawn
  swatch.red.value = w.rage
}
const colours = new Map()
const rgb = (c) => {
  if (!colours.has(c)) colours.set(c, new T.Color(c))
  return colours.get(c)
}
export class Paper extends Kit {
  // Bake only the parts on the same side of a hinge. A crease remains a real pivot.
  geo() {
    let count = 0,
      n = 0
    for (const { geo, items } of this.bins.values()) {
      count += geo.attributes.position.count * items.length
      n += (geo.index?.count ?? geo.attributes.position.count) * items.length
    }
    const pos = new Float32Array(count * 3),
      norm = new Float32Array(pos.length),
      col = new Float32Array(pos.length),
      mark = new Uint8Array(count),
      idx = count > 65534 ? new Uint32Array(n) : new Uint16Array(n)
    let off = 0,
      j = 0
    const p = v(),
      normal = new T.Matrix3()
    for (const { geo, items } of this.bins.values()) {
      const a = geo.attributes.position,
        b = geo.attributes.normal,
        indices = geo.index?.array
      for (const [mx, c] of items) {
        normal.getNormalMatrix(mx)
        const dye = rgb(c)
        const tag =
          c === lamp
            ? 1
            : c === gold || c === leaf
              ? 2
              : c === red || c === blue || c === slate
                ? 3
                : c === 0xffea95
                  ? 4
                  : 0
        for (let i = 0; i < a.count; i++) {
          const k = 3 * (off + i)
          p.fromBufferAttribute(a, i).applyMatrix4(mx).toArray(pos, k)
          p.fromBufferAttribute(b, i).applyMatrix3(normal).normalize().toArray(norm, k)
          dye.toArray(col, k)
          mark[off + i] = tag
        }
        for (let i = 0; i < (indices?.length ?? a.count); i++) idx[j++] = off + (indices ? indices[i] : i)
        off += a.count
      }
    }
    const geo = new T.BufferGeometry()
    for (const [k, arr] of Object.entries({ position: pos, normal: norm, color: col, mark }))
      geo.setAttribute(k, new T.BufferAttribute(arr, k === 'mark' ? 1 : 3))
    geo.setIndex(new T.BufferAttribute(idx, 1))
    geo.computeBoundingSphere()
    this.bins.clear()
    return geo
  }
  end(parent, cast = true) {
    return part(parent, this.geo(), cast)
  }
  quad(c, a, b, d, e) {
    this.triangles(c, [a, b, d, d, e, a])
  }
  star(c, x, y, z, r, n = 4) {
    const at = (a, h) => [x + h * Math.sin(a), y + h * Math.cos(a), z]
    const points = []
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n
      points.push(
        at(a - PI / n, r * 0.22),
        at(a, r),
        at(a + PI / n, r * 0.22),
        at(a - PI / n, r * 0.22),
        at(a + PI / n, r * 0.22),
        [x, y, z],
      )
    }
    this.triangles(c, points)
  }
  kite(c, x, y, z, w, h) {
    this.quad(c, [x, y + h, z], [x + w, y, z], [x, y - h, z], [x - w, y, z])
  }
  // Polygonal arc in the x/z plane. An annular sheet, with exposed edges.
  wedge(c, r0, r1, y, a0, a1, steps = 16, center = 0) {
    const points = [],
      at = (r, a) => [Math.sin(a) * r, y, Math.cos(a) * r - center]
    for (let i = 0; i < steps; i++) {
      const a = a0 + ((a1 - a0) * i) / steps,
        b = a0 + ((a1 - a0) * (i + 1)) / steps
      const A = at(r0, a),
        B = at(r1, a),
        C = at(r1, b),
        D = at(r0, b)
      points.push(A, B, C, C, D, A)
    }
    this.triangles(c, points)
  }
  rim(c, r, y, h, a0 = 0, a1 = TAU, steps = 48, center = 0) {
    const points = [],
      at = (a, l) => [Math.sin(a) * r, y + l, Math.cos(a) * r - center]
    for (let i = 0; i < steps; i++) {
      const a = a0 + ((a1 - a0) * i) / steps,
        b = a0 + ((a1 - a0) * (i + 1)) / steps
      const A = at(a, 0),
        B = at(a, h),
        C = at(b, h),
        D = at(b, 0)
      points.push(A, B, C, C, D, A)
    }
    this.triangles(c, points)
  }
  // Arcaded negative space beneath a stone lintel, in the XY plane.
  arch(c, x, y, z, r, h, steps = 12) {
    const pts = []
    for (let j = 0; j < steps; j++) {
      const a = (j * PI) / steps,
        b = a + PI / steps
      const pt = (q) => [x + r * Math.cos(q), y + r * Math.sin(q), z]
      const A = pt(a),
        B = pt(b),
        C = [B[0], y + h, z],
        D = [A[0], y + h, z]
      pts.push(A, B, C, C, D, A)
    }
    this.triangles(c, pts)
  }
}
export function part(parent, geo, cast = true) {
  const mesh = new T.Mesh(geo, surface)
  mesh.receiveShadow = true
  mesh.castShadow = cast
  parent.add(mesh)
  return mesh
}
export function copies(parent, geo, n, cast = false) {
  const mesh = new T.InstancedMesh(geo, surface, n)
  mesh.castShadow = cast
  mesh.receiveShadow = cast
  mesh.frustumCulled = false
  parent.add(mesh)
  const obj = new T.Object3D()
  const set = (i, x, y, z, a, b, d, w = 1, h = w, l = w) => {
    obj.position.set(x, y, z)
    obj.rotation.set(a, b, d, 'YXZ')
    obj.scale.set(w, h, l)
    obj.updateMatrix()
    mesh.setMatrixAt(i, obj.matrix)
  }
  return {
    mesh,
    set,
    commit: (n) => {
      mesh.count = n
      mesh.visible = n > 0
      mesh.instanceMatrix.needsUpdate = true
    },
  }
}
export function ring(parent, r, c, width = 0.015) {
  const k = new Paper()
  k.wedge(c, r - width, r + width, 0, 0, TAU, 96)
  return k.end(parent, false)
}
export function hinge(parent, x = 0, y = 0, z = 0) {
  return group(parent, x, y, z)
}
export const shine = 0xffea95
