// A boot is built in local coordinates with its toe along +Z. All the trim
// shares the section tables of the leather so it follows the instep and welt.
const black = 0x0d0b0e,
  ink = 0x161317,
  leather = 0x231c20,
  heel = 0x191416,
  chestnut = 0x412d26,
  gold = 0xebac51,
  light = 0xffde9f,
  antique = 0x995123
const tau = 2 * Math.PI
const sin = Math.sin,
  cos = Math.cos
const ring = (n, fn) => Array.from({ length: n }, (_, i) => fn((tau * i) / n, i))
const between = (rows, u) => {
  const a = rows.findIndex((p) => p[0] >= u)
  if (a < 0) return rows.at(-1)
  if (!a) return rows[0]
  const p = rows[a - 1],
    q = rows[a],
    f = (u - p[0]) / (q[0] - p[0])
  return p.map((v, i) => v + (q[i] - v) * f)
}
export function boot(k, s, x) {
  const yaw = 0.55,
    ca = cos(yaw),
    sa = sin(yaw)
  const P = (u, y, z) => [x + u * ca + z * sa, y, z * ca - u * sa]
  const cord = (rows, w, c = black, n = 5) =>
    k.tube(
      rows.map((a) => P(...a)),
      w,
      c,
      n,
    )
  // Close both ends of each loft, including the small buttons and heel.
  function solid(rows, col) {
    let prev
    for (let j = 0; j < rows.length; j++) {
      const pts = rows[j]
      const row = pts.map((p, i) => k.pt(P(...p), typeof col === 'function' ? col(j, i) : col))
      if (prev)
        for (let i = 0; i < row.length; i++) {
          const n = (i + 1) % row.length
          k.patch(prev[i], row[i], prev[n], row[n])
        }
      if (j === 0 || j === rows.length - 1) {
        const center = pts.reduce((v, p) => v.map((a, i) => a + p[i] / pts.length), [0, 0, 0])
        const cap = k.pt(P(...center), typeof col === 'function' ? col(j, 0) : col)
        for (let i = 0; i < row.length; i++) {
          const n = (i + 1) % row.length
          k.idx.push(cap, j ? row[n] : row[i], j ? row[i] : row[n])
        }
      }
      prev = row
    }
  }
  // Heel cup, high arch, ball and narrowing point. Each row is
  // longitudinal position, half-width, vamp height, bottom of vamp.
  const foot = [
    [-57, 3, 1961, 1974],
    [-49, 23, 1949, 1989],
    [-34, 34, 1941, 1998],
    [-16, 37, 1937, 2001],
    [1, 37, 1937, 2004],
    [19, 35, 1940, 2017],
    [36, 34, 1950, 2038],
    [53, 32, 1970, 2064],
    [69, 31, 1996, 2081],
    [82, 34, 2021, 2085],
    [97, 37, 2043, 2085],
    [117, 36, 2056, 2085],
    [140, 28, 2064, 2084],
    [163, 17, 2073, 2081],
    [180, 3, 2076, 2079],
  ]
  const outline = [
    [0, 0],
    [0.58, 0.051],
    [0.89, 0.175],
    [1, 0.44],
    [0.962, 0.79],
    [0.87, 0.965],
    [0.49, 1],
    [-0.49, 1],
    [-0.87, 0.965],
    [-0.962, 0.79],
    [-1, 0.44],
    [-0.89, 0.175],
    [-0.58, 0.051],
  ]
  solid(
    foot.map(([z, w, h, b]) => outline.map(([u, t]) => [u * w, h + (b - h) * t, z])),
    (j, i) => (i === 0 || i === 11 ? leather : i >= 5 && i <= 8 ? black : ink),
  )
  // Welt and outsole have a curved sole under the arch and a flat contact patch.
  const edge = [
    [0, -3],
    [0.86, -3],
    [1, 0],
    [1, 6],
    [0.91, 10],
    [-0.91, 10],
    [-1, 6],
    [-1, 0],
    [-0.86, -3],
  ]
  solid(
    foot.map(([z, w, h, b]) => edge.map(([u, t]) => [u * (w + 1), b + t, z])),
    (j, i) => (i === 2 || i === 7 ? chestnut : black),
  )
  for (const side of [-1, 1]) {
    cord(
      foot.slice(7).map(([z, w, , b]) => [side * (w + 1), b + 2, z]),
      [0.2, 1.1, 1.4, 1.6, 1.6, 1.4, 1, 0.3],
      gold,
    )
  }
  // Flared Louis heel. The cap and the ball of the foot share y = 2095.
  const heelRings = [
    [1980, -22, 29, 32],
    [1999, -25, 29, 30],
    [2014, -28, 19, 17],
    [2040, -28, 11, 10],
    [2074, -32, 7, 7],
    [2086, -33, 9, 8],
    [2089, -33, 10, 9],
    [2095, -33, 10, 9],
  ]
  solid(
    heelRings.map(([y, z, w, d]) => ring(12, (a) => [sin(a) * w, y, z + d * cos(a)])),
    (j, i) => (j === 6 ? antique : i % 5 ? heel : black),
  )
  // The open flared collar turns back into the stocking, hiding the cut edge.
  const shaft = [
    [1842, -2, 46, 46],
    [1860, -1, 41, 42],
    [1881, -1, 35, 38],
    [1901, -1, 33, 34],
    [1930, 0, 32, 35],
    [1951, -2, 34, 41],
    [1972, -2, 35, 44],
    [1981, -3, 33, 41],
  ]
  const sleeve = ([y, z, w, d], a) => [
    w * sin(a),
    y + Math.max(0, 1 - (y - 1842) / 42) * (5 + 5 * s * sin(a)),
    z + d * cos(a),
  ]
  const lining = [
    [1869, 0, 23, 23],
    [1843, 0, 33, 33],
  ]
  solid(
    [...lining, ...shaft].map((p) => ring(18, (a) => sleeve(p, a))),
    (j, i) => (j === 1 ? chestnut : j < 4 ? black : i === 2 || i === 15 ? leather : ink),
  )
  const seam = (y, a, d = 0) => {
    const p = sleeve(between(shaft, y), a)
    p[0] += d * sin(a)
    p[2] += d * cos(a)
    return p
  }
  cord(
    shaft.map(([y]) => seam(y, Math.PI)),
    1.45,
    chestnut,
  )
  for (const side of [-1, 1]) {
    cord(
      shaft.map(([y]) => seam(y, 0.81 * side)),
      1.3,
      black,
    )
    cord(
      shaft.map(([y]) => seam(y, 0.89 * side)),
      0.63,
      antique,
      4,
    )
  }
  // Domed gilt buttons follow the fastening all the way down to the instep.
  function button(u, y, z, r) {
    const slices = [
      [-4, 0.64],
      [-2, 1.06],
      [0, 1],
      [1.6, 0.77],
      [2.7, 0.37],
      [3.1, 0.21],
    ]
    solid(
      slices.map(([d, w]) => ring(10, (a) => [u + w * r * sin(a), y - w * r * cos(a), z + d])),
      (j, i) => (j >= 4 ? antique : j === 1 || i === 7 ? light : gold),
    )
  }
  const buttons = [...[1867, 1901, 1935].map((y) => seam(y, -0.24, 1))]
  for (const z of [53, 75]) {
    const [, , h, b] = between(foot, z)
    buttons.push([-8, h + (b - h) * 0.02, z])
  }
  for (const [i, p] of buttons.entries()) {
    button(...p, 7.4 - i * 0.51)
    const [u, y, z] = p
    if (i < 3) cord([p, [u + 9, y + 3, z + 1], seam(y + 13, 0.42)], [1.2, 1.25, 0.45], gold)
  }
  const [, bow] = buttons
  const [u, y, z] = bow
  for (const side of [-1, 1]) {
    const pts = [
      [0, 0, 1],
      [14, side * 7, 10],
      [28, side * 4, 16],
      [32, side * 12, 25],
      [21, side * 10, 20],
      [8, 0, 9],
      [0, 0, 1],
    ]
    cord(
      pts.map(([a, b, c]) => [u + a * side, y + b, z + c]),
      [1.6, 2.6, 2.7, 1.8, 1.6, 2.1, 1.6],
    )
  }
  cord([bow, [14, 1907, 48], [26, 1934, 57], [30, 1955, 67], [36, 1963, 70]], [3, 2.4, 2, 1.4, 0.5])
  cord([bow, [-6, 1915, 54], [-10, 1932, 61], [-7, 1943, 68]], [2, 2, 1.9, 0.6])
  // Fine stitched chevrons hug the front of the toe.
  for (const side of [-1, 1]) {
    const pts = [
      [0, 104],
      [0.3, 110],
      [0.58, 118],
      [0.89, 126],
      [1, 133],
    ].map(([u, z], i) => {
      const [, w, h, b] = between(foot, z)
      return [u * w * side, h + (b - h) * [0, 0.025, 0.051, 0.175, 0.44][i], z]
    })
    cord(pts, [1.24, 1.1, 0.96, 0.71, 0.31], light)
  }
}
