// Tailored surfaces and trims share the same cross sections.
import { T, TAU, PI, v, clamp } from '../atelier.js'
const ink = 0x0e0c0d,
  red = 0xb81c0f,
  vermilion = 0xe72e13,
  wine = 0x631313,
  ivory = 0xffebc5,
  teal = 0x103e3b,
  sea = 0x082924,
  gold = 0xe9ac4f
const torso = [
  [472, 332, 381, -3, 54],
  [493, 271, 411, -6, 70],
  [518, 240, 443, -5, 88],
  [554, 231, 454, -3, 108],
  [589, 245, 464, 0, 122],
  [635, 271, 474, 0, 127],
  [688, 305, 475, 4, 104],
  [753, 333, 452, 4, 87],
  [809, 334, 446, 0, 79],
  [845, 319, 451, 0, 88],
  [912, 277, 484, -6, 107],
  [988, 249, 511, -15, 125],
  [1022, 251, 510, -16, 124],
  [1037, 273, 496, -14, 108],
]
function at(y, a, extra = 0) {
  const j = clamp(
      torso.findIndex((r) => r[0] >= y),
      1,
      torso.length - 1,
    ),
    low = torso[j - 1],
    high = torso[j],
    f = (y - low[0]) / (high[0] - low[0])
  const [, l, r, z, d] = low.map((n, i) => n + (high[i] - n) * f)
  return [(l + r) * 0.5 + ((r - l) * 0.5 + extra) * Math.sin(a), y, z + (d + extra) * Math.cos(a)]
}
const steps = (n, fn) => Array.from({ length: n }, (_, i) => fn(i / (n - 1), i))
function hem(k, fn, n, c, g = 0) {
  let prev
  for (let i = 0; i <= n; i++) {
    const p = fn(i / n),
      q = p.map((point) => k.pt(point, c))
    if (prev) k.patch(prev[0], q[0], prev[1], q[1])
    prev = q
  }
  if (g)
    for (const i of [0, 1])
      k.tube(
        steps(n + 1, (u) => fn(u)[i]),
        g,
        gold,
      )
}
function button(k, p, r) {
  const [x, y, z] = p
  k.disk(x, y, z, r, ink, 5, 18)
  k.disk(x, y, z + 3, r * 0.81, gold, 5, 18)
  k.disk(x, y, z + 5, r * 0.4, 0xb86819, 4, 14)
  k.star(x, y, z + 7, r * 0.68, ivory)
}
export function coat(k) {
  k.loft(
    [
      [324, 356, 384, -5, 36],
      [363, 343, 410, -2, 56],
      [421, 333, 410, 1, 50],
      [481, 316, 411, -2, 58],
      [534, 302, 415, -2, 54],
    ],
    ivory,
    0xfbd197,
    26,
  )
  k.loft(torso, teal, sea, 38)
  for (const s of [-1, 1]) {
    const line = steps(26, (u) => at(503 + u * 494, PI + s * (0.58 - 0.15 * Math.sin(u * PI)), 4))
    k.tube(line, 2.7, gold)
    k.tube(
      steps(20, (u) => at(577 + u * 397, s * 1.33, 4)),
      5,
      ink,
    )
    k.tube(
      steps(20, (u) => at(585 + u * 389, s * 1.2, 4)),
      1.5,
      gold,
    )
  }
  // Printed panels are wrapped around the coat. No facial or sleeve projection.
  hem(
    k,
    (t) => {
      const y = 617 + t * 307
      return [at(y, 0.08, 4), at(y, 0.63, 4)]
    },
    22,
    ink,
    2.3,
  )
  for (let i = 0; i < 6; i++) {
    const y = 693 + i * 41
    button(k, at(y, 0.25, 13), 11.3 - i * 0.37)
  }
  for (let i = 0; i < 10; i++) {
    const [x, y, z] = at(664 + i * 27, 0.516, 10)
    k.star(x, y, z, 8.7)
  }
  k.facet(
    [
      [294, 456, -78],
      [355, 437, -74],
      [398, 452, -86],
      [439, 486, -92],
      [418, 551, -96],
      [331, 573, -113],
      [267, 522, -89],
    ],
    0,
    14,
    sea,
    teal,
  )
  k.tube(
    [
      [277, 488, -97],
      [314, 463, -109],
      [367, 452, -104],
      [403, 458, -101],
      [443, 492, -95],
    ],
    3,
    gold,
  )
  k.ring(358, 603, -136, 46, 3, gold)
  k.star(358, 603, -140, 59)
  const lapel = [
    [248, 471, 76],
    [307, 491, 103],
    [382, 577, 132],
    [429, 689, 111],
    [350, 611, 140],
    [259, 561, 107],
    [219, 527, 86],
    [245, 520, 90],
  ]
  k.facet(lapel, 0, 17, sea, ink)
  k.facet(
    [
      [287, 509, 120],
      [362, 525, 149],
      [424, 677, 139],
      [354, 602, 151],
    ],
    0,
    16,
    teal,
    ink,
  )
  k.tube(
    [
      [421, 666, 144],
      [297, 517, 129],
      [357, 534, 153],
    ],
    3.5,
    gold,
  )
  k.star(347, 550, 157, 32)
  k.star(375, 593, 160, 13)
  k.facet(
    [
      [286, 448, 86],
      [371, 439, 99],
      [350, 479, 102],
      [381, 539, 134],
    ],
    0,
    19,
    teal,
    sea,
  )
  k.facet(
    [
      [398, 477, 87],
      [480, 519, 68],
      [426, 532, 94],
      [408, 550, 125],
    ],
    0,
    21,
    teal,
    ink,
  )
  // Cravat and folded lace.
  k.loft(
    [
      [463, 331, 409, 2, 59],
      [484, 320, 422, 6, 73],
      [506, 326, 421, 9, 77],
      [526, 344, 407, 11, 72],
    ],
    red,
    wine,
    24,
  )
  k.tube(
    [
      [329, 492, -21],
      [362, 503, -85],
      [421, 500, -12],
    ],
    9,
    wine,
  )
  k.tube(
    [
      [365, 481, 85],
      [393, 514, 120],
      [401, 536, 141],
      [412, 551, 147],
    ],
    [22, 32, 28, 15],
    red,
    10,
    wine,
  )
  k.tube(
    [
      [368, 497, 113],
      [400, 525, 156],
      [418, 514, 143],
    ],
    [3, 5, 1],
    ink,
  )
  k.facet(
    [
      [407, 540, 112],
      [514, 586, 55],
      [482, 639, 86],
      [416, 587, 133],
    ],
    0,
    22,
    red,
    wine,
  )
  k.tube(
    [
      [416, 550, 138],
      [478, 594, 115],
      [489, 612, 99],
    ],
    [1, 5, 2],
    wine,
  )
  for (let i = 2; i >= 0; i--) {
    const x = 409 + i * 12,
      y = 547 + i * 35,
      z = 177 - 12 * i
    k.facet(
      [
        [x - 15, y, z],
        [x + 9, y + 1, z + 5],
        [x + 58, y + 65, z - 12],
        [x + 39, y + 56, z - 6],
        [x + 25, y + 76, z + 4],
        [x + 10, y + 56, z + 2],
        [x, y + 65, z - 1],
      ],
      0,
      16,
      ivory,
      0xb66b2a,
    )
    k.tube(
      [
        [x - 2, y + 6, z + 3],
        [x + 22, y + 46, z + 8],
        [x + 25, y + 70, z + 5],
      ],
      [1, 3, 0.4],
      0xd69444,
    )
  }
}
function cuff(k, p, q, r) {
  const a = v(...p),
    b = v(...q),
    axis = b.clone().sub(a).normalize()
  const right = v(0, 0, 1).cross(axis).normalize(),
    face = axis.clone().cross(right).normalize()
  const ring = (t, f = 1) =>
    steps(29, (u) =>
      a
        .clone()
        .lerp(b, t)
        .addScaledVector(right, f * r * Math.sin(TAU * u))
        .addScaledVector(face, f * r * Math.cos(TAU * u))
        .toArray(),
    )
  k.tube([p, a.clone().lerp(b, 0.18).toArray(), q], [1.1 * r, 0.91 * r, 0.712 * r], teal, 28, sea)
  k.tube(ring(0.04, 1.063), 4, gold)
  k.tube(ring(0.91, 0.776), 3, gold)
  const [x, y, z] = a
    .clone()
    .lerp(b, 0.45)
    .addScaledVector(face, 0.902 * r)
    .toArray()
  k.star(x, y, z, 38)
  for (let i = 0; i < 9; i++) {
    const u = (TAU * i) / 9
    const point = (t, h) =>
      a
        .clone()
        .lerp(b, t)
        .addScaledVector(right, h * r * Math.sin(u))
        .addScaledVector(face, h * r * Math.cos(u))
        .toArray()
    k.tube(
      [point(0.98, 0.51), point(1.16, 0.68), point(1.47 + 0.08 * Math.cos(i * 2.6), 0.79)],
      [18, 19, 0.1],
      ivory,
      8,
      0xc18650,
    )
  }
}
export function arms(k, s) {
  if (s === -1) {
    k.tube(
      [
        [283, 520, 16],
        [257, 567, 35],
        [237, 626, 41],
        [198, 732, 58],
        [163, 815, 79],
        [166, 831, 80],
      ],
      [24, 67, 51, 46, 44, 35],
      teal,
      18,
      sea,
    )
    k.tube(
      [
        [281, 522, 14],
        [255, 551, 30],
        [239, 575, 40],
        [228, 606, 47],
      ],
      [38, 63, 72, 57],
      sea,
      19,
      ink,
    )
    k.facet(
      [
        [175, 594, 47],
        [221, 535, 90],
        [269, 535, 106],
        [320, 602, 94],
        [243, 585, 115],
      ],
      0,
      16,
      teal,
      sea,
    )
    for (let j = 0; j < 5; j++) {
      const shift = j * 8
      k.tube(
        [
          [225 + shift, 601, 95],
          [202 + shift, 677, 95],
          [189 + shift * 0.5, 698, 109],
        ],
        [0.4, 2.5, 0.25],
        sea,
      )
    }
    k.tube(
      [
        [183, 590, 69],
        [240, 575, 116],
        [303, 589, 103],
      ],
      [1.3, 4, 0.6],
      ink,
    )
    k.tube(
      [
        [157, 813, 77],
        [173, 828, 87],
        [226, 865, 111],
        [291, 891, 132],
        [331, 902, 149],
      ],
      [40, 45, 40, 33, 24],
      teal,
      18,
      sea,
    )
    cuff(k, [211, 850, 110], [287, 888, 135], 67)
    k.tube(
      [
        [309, 894, 145],
        [338, 899, 157],
        [374, 880, 166],
      ],
      [22, 25, 16],
      ink,
      10,
    )
    for (let i = 0; i < 4; i++)
      k.tube(
        [
          [351, 890 + i * 6, 160],
          [391, 855 + i * 11, 168],
          [422, 866 + i * 9, 150],
        ],
        [7, 5.7, 0.35],
        ink,
        8,
      )
    k.tube(
      [
        [336, 888, 171],
        [348, 868, 171],
        [368, 877, 172],
      ],
      [10, 8, 0.5],
      ink,
    )
  } else {
    k.tube(
      [
        [418, 528, -23],
        [430, 566, -26],
        [445, 625, -19],
        [455, 713, -4],
        [461, 790, 13],
        [470, 805, 20],
      ],
      [34, 55, 50, 41, 38, 26],
      sea,
      16,
      teal,
    )
    k.tube(
      [
        [454, 792, 13],
        [466, 795, 16],
        [500, 748, 34],
        [540, 670, 58],
        [565, 620, 71],
      ],
      [30, 37, 39, 32, 23],
      teal,
      17,
      sea,
    )
    cuff(k, [501, 741, 39], [544, 665, 66], 65)
    k.tube(
      [
        [549, 653, 61],
        [574, 577, 78],
        [598, 543, 96],
        [622, 522, 103],
      ],
      [25, 20, 18, 21],
      ink,
      14,
    )
    k.tube(
      [
        [599, 539, 98],
        [621, 516, 108],
        [649, 500, 105],
        [675, 492, 100],
      ],
      [15, 34, 24, 6],
      ink,
      14,
    )
    k.tube(
      [
        [632, 500, 109],
        [672, 469, 113],
        [703, 465, 116],
        [723, 464, 117],
        [739, 458, 118],
      ],
      [13, 9, 7, 5, 0.35],
      ink,
      9,
    )
    for (let n = 0; n < 3; n++) {
      const x = 687 + n * 13,
        y = 501 + n * 16,
        z = 117 - n * 7
      k.tube(
        [
          [624, 515 + n * 12, 110],
          [673, y, z],
          [x, y - 4, z],
          [x + 4, y + 18, z],
          [x + 14, y + 37, z - 3],
        ],
        [11, 9, 7, 6, 0.3],
        ink,
        9,
      )
      k.tube(
        [
          [646, y + 7, z + 9],
          [675, y - 6, z + 8],
          [x - 3, y - 9, z + 5],
        ],
        [0.6, 1.8, 0.4],
        0xd69a4e,
      )
    }
    k.tube(
      [
        [608, 524, 125],
        [622, 533, 135],
        [650, 528, 137],
        [671, 539, 132],
      ],
      [13, 12, 9, 1],
      ink,
      10,
    )
    k.tube(
      [
        [556, 628, 79],
        [574, 583, 97],
        [584, 562, 103],
      ],
      [1, 1.8, 0.2],
      0xffdc9b,
    )
    k.tube(
      [
        [631, 490, 120],
        [665, 471, 124],
        [680, 465, 121],
      ],
      [1, 1.5, 0.3],
      ivory,
    )
  }
}
