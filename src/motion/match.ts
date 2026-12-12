import { seededRandom } from '../engines/procedural'
export type Points = { positions: Float32Array; colors: Float32Array; sizes: Float32Array }
export function points(count: number): Points {
  return {
    positions: new Float32Array(count * 3),
    colors: new Float32Array(count * 3),
    sizes: new Float32Array(count),
  }
}
export function match(source: Points, n: number, method: string, seed: number) {
  const random = seededRandom(seed)
  const length = source.sizes.length
  if (!length) throw Error('No visible particles')
  const ids = Uint32Array.from({ length }, (_, i) => i)
  if (method !== 'Index') {
    const ranks = Float64Array.from(ids, (i) =>
      method === 'Random'
        ? random()
        : Math.floor(source.positions[i * 3]! * 32) * 10000 +
          source.positions[i * 3 + 1]! * 100 +
          source.positions[i * 3 + 2]!,
    )
    ids.sort((a, b) => ranks[a]! - ranks[b]!)
  }
  let stride = Math.round(n * 0.61803398875)
  function gcd(x: number, y: number): number {
    return y ? gcd(y, x % y) : x
  }
  while (gcd(n, stride) !== 1) stride++
  const out = points(n)
  for (let i = 0; i < n; i++) {
    // A low-discrepancy permutation keeps adaptive prefixes representative.
    const rank = (i * stride) % n
    const j = ids[Math.floor((rank * length) / n)]!
    out.sizes[i] = source.sizes[j]!
    for (let d = 0; d < 3; d++) {
      out.positions[3 * i + d] = source.positions[3 * j + d]!
      out.colors[3 * i + d] = source.colors[3 * j + d]!
    }
  }
  return out
}
export function fromPixels(p: ImageData) {
  const step = Math.max(1, Math.ceil(Math.sqrt((p.width * p.height) / 260000)))
  const ids = []
  for (let y = 0; y < p.height; y += step)
    for (let x = 0; x < p.width; x += step) {
      const i = y * p.width + x
      if (p.data[i * 4 + 3]! > 25) ids.push(i)
    }
  const out = points(ids.length),
    scale = 2.6 / Math.max(p.width, p.height)
  ids.forEach((i, j) => {
    out.positions[j * 3] = ((i % p.width) - p.width / 2) * scale
    out.positions[j * 3 + 1] = (p.height / 2 - Math.floor(i / p.width)) * scale
    for (let d = 0; d < 3; d++) out.colors[j * 3 + d] = (p.data[i * 4 + d]! / 255) ** 2.2
    out.sizes[j] = p.data[i * 4 + 3]! / 255
  })
  return out
}
