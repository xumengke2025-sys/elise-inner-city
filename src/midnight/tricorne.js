// Coordinates on the 1440 x 850 design sheet, y down. The crown, the rolled
// brim, its lining, the rosette and the two vanes of the quill are closed solids.
const black = 0x110f12,
  felt = 0x1d1a1d,
  satin = 0x252125,
  charcoal = 0x322628,
  braid = 0xe3a048,
  light = 0xffdfa0,
  white = 0xffefd2,
  straw = 0xe0ba84,
  ruby = 0xb1190a,
  scarlet = 0xef2c10,
  claret = 0x680d08
const tau = Math.PI * 2
const mix = (a, b, q) => a.map((x, i) => x + (b[i] - x) * q)
const move = ([x, y, z], dx, dy, dz) => [x + dx, y + dy, z + dz]
const loop = (n, fn) => Array.from({ length: n }, (_, i) => fn((i * tau) / n, i))
function link(k, a, b) {
  for (let j = 0; j < a.length; j++) {
    const i = (j + 1) % a.length
    k.patch(a[j], b[j], a[i], b[i])
  }
}
function close(k, row, p, col, reverse = false) {
  const center = k.pt(p, col)
  row.forEach((v, i) => {
    const next = row[(i + 1) % row.length]
    k.idx.push(center, reverse ? next : v, reverse ? v : next)
  })
}
function crown(k) {
  const layers = [
    [394, 220, 161, 153, black],
    [394, 193, 174, 162, black],
    [394, 162, 173, 159, satin],
    [397, 112, 167, 151, felt],
    [406, 53, 144, 130, black],
    [411, 29, 135, 115, black],
    [414, 13, 117, 104, felt],
    [419, 5, 65, 81, satin],
    [419, 18, 31, 50, felt],
  ]
  let row
  for (const [x, y, w, d, col] of layers) {
    const next = loop(32, (a) =>
      k.pt([x + w * Math.sin(a), y - 12 * Math.sin(a) + 7 * Math.cos(2 * a), d * Math.cos(a) - 3], col),
    )
    if (row) link(k, row, next)
    else close(k, next, [394, 198, 0], black, true)
    row = next
  }
  close(k, row, [422, 19, 0], felt)
}
const depth = (x) => 225 - 0.00142 * (x - 416) ** 2
// Radial sections are defined by the foot of the fold and the turned-up lip.
// The lining returns all the way under the crown to prevent open side seams.
function brim(k) {
  const front = [
    [193, 250, 193, 248],
    [223, 251, 229, 220],
    [255, 254, 266, 194],
    [283, 254, 303, 165],
    [310, 250, 338, 141],
    [341, 246, 370, 106],
    [373, 236, 400, 77],
    [405, 222, 429, 59],
    [438, 211, 460, 43],
    [470, 205, 490, 31],
    [495, 205, 519, 19],
    [521, 213, 546, 9],
    [540, 240, 551, 54],
    [563, 276, 558, 97],
    [581, 297, 567, 138],
    [610, 323, 590, 182],
    [629, 332, 616, 225],
    [660, 335, 654, 278],
    [704, 340, 703, 339],
  ]
  const edges = front.map(([x, y, X, Y]) => [
    [x, y, depth(x)],
    [X, Y, depth(X)],
  ])
  const reverse = [
    [682, 321, 39, 671, 295, 13],
    [636, 290, -35, 618, 195, -65],
    [563, 258, -107, 537, 109, -143],
    [495, 246, -158, 468, 95, -215],
    [414, 240, -192, 405, 92, -247],
    [362, 240, -195, 341, 99, -246],
    [296, 245, -179, 270, 108, -206],
    [245, 248, -144, 215, 120, -159],
    [201, 249, -88, 166, 137, -92],
    [186, 249, -19, 137, 153, -31],
    [187, 249, 53, 156, 183, 61],
    [190, 250, 110, 185, 222, 116],
  ]
  for (const [x, y, z, X, Y, Z] of reverse)
    edges.push([
      [x, y, z],
      [X, Y, Z],
    ])
  const sections = edges.map(([base, rim]) => {
    const dist = Math.hypot(base[0] - 394, base[2]),
      dx = (base[0] - 394) / dist,
      dz = base[2] / dist
    const inner = [394 + 134 * dx, 208 - 9 * dx, 122 * dz]
    const top = move(rim, -8 * dx, 1, -8 * dz)
    const back = move(base, -9 * dx, -8, -9 * dz)
    return [
      inner,
      move(mix(inner, base, 0.65), 0, 10, 0),
      base,
      rim,
      top,
      back,
      move(mix(inner, base, 0.62), 0, -4, 0),
      move(inner, 0, -8, 0),
    ]
  })
  const cols = [black, felt, black, charcoal, felt, satin, felt, black]
  let first, prev
  for (let j = 0; j < cols.length; j++) {
    const cur = sections.map((s) => k.pt(s[j], cols[j]))
    if (prev) link(k, prev, cur)
    else first = cur
    prev = cur
  }
  link(k, prev, first)
  const rim = edges.map(([b, r]) => r)
  k.tube([...rim, rim[0]], 3.2, light, 6)
  k.tube(
    [...rim.slice(3, 18)].map(([x, y, z]) => [x, y + 1, z + 2.4]),
    2.5,
    braid,
    5,
  )
  k.tube(
    edges.slice(3, 17).map(([b, r]) => move(mix(b, r, 0.924), 0, 0, 3.7)),
    1.7,
    braid,
    5,
  )
  k.tube(
    edges.slice(front.length, edges.length - 1).map(([b, r]) => move(mix(b, r, 0.89), 0, 0, -4)),
    2.1,
    braid,
    5,
  )
  k.tube(
    edges.slice(21, 27).map(([b, r]) => move(mix(b, r, 0.83), 0, 0, -4)),
    1.5,
    light,
    5,
  )
  // A gilt sunburst on the rear turn-up.
  k.star(406, 174, -223, 35, braid)
  k.ring(406, 174, -224, 17, 1.8, light, 1, 0, 20)
}
// Raised embroidery follows the curvature of the front fold.
function heavens(k) {
  function ray(x, y, r, n = 4) {
    const center = k.pt([x, y, depth(x) + 9], light)
    const row = loop(n * 2, (a, j) => {
      const d = j % 2 ? r * 0.16 : j % 4 ? r * 0.64 : r
      const u = x + d * Math.sin(a + 0.23)
      return k.pt([u, y + d * Math.cos(a + 0.23), depth(u) + 4.4], j % 2 ? braid : light)
    })
    for (let j = 0; j < row.length; j++) k.idx.push(center, row[j], row[(j + 1) % row.length])
  }
  ray(496, 108, 57, 12)
  for (const p of [
    [444, 165, 13],
    [441, 89, 5],
    [474, 57, 7],
    [521, 44, 9],
    [539, 73, 7],
    [498, 174, 7],
    [396, 144, 5],
    [542, 131, 7],
    [463, 193, 5],
    [510, 60, 4],
    [383, 161, 4],
  ])
    ray(...p)
  const moon = []
  for (let j = 0; j <= 13; j++) {
    const a = 1.05 + (4.18 * j) / 13
    moon.push([416 + 17 * Math.cos(a), 125 + 17 * Math.sin(a)])
  }
  for (let j = 0; j <= 11; j++) {
    const a = -1.35 - (3.58 * j) / 11
    moon.push([421 + 15 * Math.cos(a), 125 + 15 * Math.sin(a)])
  }
  k.facet(moon, (x) => depth(x) + 4.6, 4.4, braid, light)
  k.tube(
    loop(21, (a, j) => {
      const t = (j * tau) / 20,
        x = 536 + 11 * Math.sin(t)
      return [x, 188 + 11 * Math.cos(t), depth(x) + 4.1]
    }),
    2.2,
    braid,
    5,
  )
  for (const [x, y] of [
    [536, 175],
    [466, 187],
    [437, 88],
    [522, 42],
    [553, 139],
  ]) {
    k.tube(
      [0, 0.5, 1].map((t) => {
        const u = x + (496 - x) * t
        return [u, y + (108 - y) * t, depth(u) + 5]
      }),
      [0.5, 1.4, 0.75],
      braid,
      4,
    )
  }
}
function cockade(k) {
  // No printed duplicate under the cockade. Its pleated disc is attached
  // along the tangent of the folded felt and finished with an enamel pin.
  const point = (a, r, h) => {
    const x = 354 + r * Math.cos(a)
    return [x, 203 + r * Math.sin(a), depth(x) + h]
  }
  let first, prev
  for (const [r, h, fold, c] of [
    [17, -3, 0, claret],
    [57, 1, 0, claret],
    [59, 9, 6, scarlet],
    [51, 10, 8, ruby],
    [16, 14, 4, ruby],
  ]) {
    const cur = loop(48, (a, i) =>
      k.pt(point(a, r - (i % 3 === 0 ? 3 : 0), h + (i % 3 ? fold : 0)), i % 3 === 0 && fold ? claret : c),
    )
    if (prev) link(k, prev, cur)
    else first = cur
    prev = cur
  }
  link(k, prev, first)
  for (let i = 0; i < 16; i++) {
    const t = (i * tau) / 16
    k.tube([point(t, 17, 20), point(t, 46, 15), point(t, 58, 13)], [1.9, 1.5, 0.25], black, 4)
  }
  k.disk(354, 203, 241, 20, black, 22, 24)
  k.disk(354, 203, 243, 18, white, 3, 24)
  k.star(354, 203, 244, 16, black)
  k.star(354, 203, 245, 11, braid)
}

// Swept plume with an arched keel and split, overlapping barbs.
// Width turns out of the picture plane towards the curled tip.
function quill(k) {
  const path = [
    [347, 179, 228, 5],
    [336, 96, 234, 27],
    [299, 36, 218, 54],
    [228, 1, 207, 77],
    [152, -3, 173, 84],
    [84, 19, 123, 76],
    [39, 69, 77, 61],
    [22, 135, 46, 48],
    [29, 192, 28, 39],
    [54, 237, 24, 28],
    [93, 257, 27, 20],
    [127, 247, 39, 13],
    [133, 219, 47, 10],
    [116, 207, 50, 9],
    [101, 216, 53, 6],
    [111, 229, 57, 1],
  ]
  const sample = (u) => {
    const i = Math.max(0, Math.min(path.length - 2, Math.floor(u))),
      t = u - i
    return path[i].map((a, j) => {
      const b = path[i + 1][j],
        d = (b - (path[i - 1] || path[i])[j]) * 0.5,
        e = ((path[i + 2] || path[i + 1])[j] - a) * 0.5
      return a + t * (d + t * (3 * (b - a) - 2 * d - e + t * (2 * (a - b) + d + e)))
    })
  }
  function vane(t, s, z) {
    const [x, y, h, r] = sample(t),
      [X, Y] = sample(t + 0.03)
    const v = Math.hypot(X - x, Y - y),
      w = s * r
    return [x + (w * (y - Y)) / v, y + (w * (X - x)) / v, h - w * 0.47 * Math.sin(0.46 * t) + z * r]
  }
  const points = Array.from({ length: 61 }, (_, i) => vane(i / 4, 0, 0.03))
  k.tube(
    points,
    points.map((_, i) => 1 + 0.11 * sample(i / 4)[3]),
    white,
    7,
    straw,
  )
  for (const side of [1, -1]) {
    let prev
    for (let j = 0; j <= 90; j++) {
      const t = j / 6,
        w = (j % 5 === 0 ? 0.5 : 1) * Math.min(1, j / 3, (90 - j) / 3)
      const row = [
        [0, 0.11],
        [0.38, 0.21],
        [0.86 * w, 0.16],
        [w, 0.02],
        [0.76 * w, -0.078],
        [0.32, -0.12],
        [0, -0.07],
      ].map(([s, d], i) => {
        const offset = Math.min(15 - t, t * 0.7, 1.45) * s * 0.87
        return k.pt(
          vane(t + offset, side * s, d),
          i === 3 && j % 5 === 0 ? black : i === 5 ? 0xf1d4a9 : white,
        )
      })
      if (prev) link(k, prev, row)
      else close(k, row, points[0], white)
      prev = row
    }
    close(k, prev, points.at(-1), white, true)
    for (let j = 1; j < 15; j++) {
      const t = j * 0.762
      const pts = [0, 0.24, 0.49, 0.68, 0.8].map((s) => vane(t + s * 1.36, s * side, 0.255 - 0.11 * s))
      k.tube(pts, [0.28, 0.96, 1.3, 0.9, 0.16], black, 4)
    }
  }
}

export function tricorne(k) {
  crown(k)
  brim(k)
  heavens(k)
  quill(k)
  cockade(k)
}
