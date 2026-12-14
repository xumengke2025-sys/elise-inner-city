import { T } from '../atelier.js'
// Bake each rigid moving object into one coloured buffer per type of ink.
// Keep independently animated parts and shared geometries separate.
const shade = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
const solid = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
export function batch(root, windows = false) {
  const groups = new Map(),
    m = new T.Matrix4(),
    n = new T.Matrix3(),
    col = new T.Color(),
    v = new T.Vector3()
  for (const o of root.children.slice()) {
    if (!o.isInstancedMesh || o.material.map) continue
    const mat = o.material.isMeshBasicMaterial ? solid : shade
    if (!groups.has(mat)) groups.set(mat, { pos: [], norm: [], col: [], idx: [] })
    const g = groups.get(mat),
      p = o.geometry.attributes.position,
      a = o.geometry.attributes.normal
    for (let j = 0; j < o.count; j++) {
      const offset = g.pos.length / 3
      o.getMatrixAt(j, m)
      n.getNormalMatrix(m)
      o.getColorAt(j, col)
      if (
        windows &&
        o.geometry.type === 'BoxGeometry' &&
        Math.abs(m.elements[5] - 0.61) < 0.002 &&
        j % 4 !== 0
      ) {
        col.b = 3
      }
      for (let h = 0; h < p.count; h++) {
        v.fromBufferAttribute(p, h).applyMatrix4(m)
        g.pos.push(v.x, v.y, v.z)
        v.fromBufferAttribute(a, h).applyNormalMatrix(n)
        g.norm.push(v.x, v.y, v.z)
        g.col.push(col.r, col.g, col.b)
      }
      const arr = o.geometry.index?.array
      for (let k = 0; k < (arr?.length ?? p.count); k++) g.idx.push(offset + (arr ? arr[k] : k))
    }
    root.remove(o)
  }
  for (const [mat, g] of groups) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(g.pos, 3))
    geo.setAttribute('normal', new T.Float32BufferAttribute(g.norm, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(g.col, 3))
    geo.setIndex(g.idx)
    root.add(new T.Mesh(geo, mat))
  }
  return root
}
