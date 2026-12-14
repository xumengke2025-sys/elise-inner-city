// Twelve continuous weights describe the same model. At zero all moods
// share the same neutral geometry, lighting and pace.
export const moods = [
  ['平静', '我听见了自己的心跳。', 'still', '0c3c55 67adac f9bb75 ffe6ac d8d9a8', 0.36],
  ['喜悦', '屋顶都开花了。', 'bloom', '27476e fa8869 fbc475 fff6b7 fff1b2', 0.12],
  ['期待', '再高一点，就能看见了。', 'lift', '234c78 6abed0 f7b167 fff8dd fee99a', 0.12],
  ['爱意', '我也向你走了一步。', 'love', '442044 b9495e ff9860 ffe7b7 ffd7a3', 0.5],
  ['焦虑', '怎么又晚了一拍？', 'rush', '171e3d 6f6673 e07d40 ffe19a f59951', 0.66],
  ['恐惧', '好想躲起来。', 'fear', '050919 28204c 5d4678 c4daff a7a1f4', 0.98],
  ['愤怒', '我也有说不的权利。', 'rage', '270c20 b62121 e44e22 ffd084 ff874a', 0.72],
  ['悲伤', '今天，允许我哭一会儿。', 'tide', '05172d 155872 548b9f e5f2ff a3d7ef', 0.84],
  ['孤独', '还有人听得见吗？', 'apart', '020a1d 103b59 254a65 fff2c9 b8d0ef', 1],
  ['怀念', '那年，你还在窗边。', 'past', '482939 ae6951 e0b579 ffefd3 fce1af', 0.38],
  ['释然', '让它飞吧。', 'free', '34567e b9c9ca f8b69c fff9dc ffeeb1', 0.1],
  ['希望', '明天，我想再试一次。', 'dawn', '12234c d4786b ffad4d fff9b5 ffd375', 0.32],
].map(([name, line, key, swatch, night], i) => ({
  name,
  line,
  key,
  colors: swatch.split(' ').map((s) => [0, 2, 4].map((j) => parseInt(s.slice(j, j + 2), 16) / 255)),
  night,
  i,
}))
export const neutral = ['10293f', '427785', 'db9861', 'ffecb7', 'eac893'].map((s) =>
  [0, 2, 4].map((j) => parseInt(s.slice(j, j + 2), 16) / 255),
)
export const unit = (t) => Math.max(0, Math.min(1, t))
export const ease = (x) => {
  const u = unit(x)
  return u * u * (3 - 2 * u)
}
export const phase = (x, a, b) => ease((x - a) / (b - a))
export const rad = Math.PI / 180
export const single = (i, w = 1) => moods.map((m) => (m.i === i ? unit(w) : 0))
export const blend = (from, to, f) => from.map((x, i) => x + (to[i] - x) * f)
export const nameOf = (i) => moods[i]?.name
export function state(weights) {
  const result = { night: 0.51, sky: neutral.map((rgb) => rgb.slice()) }
  for (const { i, key, colors, night } of moods) {
    const amount = (result[key] = weights[i] || 0)
    if (!amount) continue
    result.night += (night - 0.51) * amount
    colors.forEach((rgb, k) => rgb.forEach((v, j) => (result.sky[k][j] += (v - neutral[k][j]) * amount)))
  }
  return result
}
