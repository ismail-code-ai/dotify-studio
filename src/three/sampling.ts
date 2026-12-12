import { seededRandom } from '../engines/procedural'
import type { Cloud, GeometryPart, Model, Relief, Sampling } from './types'
type V = [number, number, number]
type Face = { part: GeometryPart; i: number; j: number; k: number; normal: V; a: V; b: V; c: V }
type Weighted<T> = { total: number; cumulative: number[]; items: T[] }
const v = (a: Float32Array, i: number): V => [a[i * 3]!, a[i * 3 + 1]!, a[i * 3 + 2]!]
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const unit = (a: V): V => {
  const r = Math.hypot(...a) || 1
  return [a[0] / r, a[1] / r, a[2] / r]
}
const list = <T>(): Weighted<T> => ({ total: 0, cumulative: [], items: [] })
function append<T>(data: Weighted<T>, item: T, weight: number) {
  if (weight > 1e-12) {
    data.total += weight
    data.cumulative.push(data.total)
    data.items.push(item)
  }
}
function pick<T>(data: Weighted<T>, normalized: number) {
  const n = normalized * data.total
  let lo = 0,
    hi = data.cumulative.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (n < data.cumulative[mid]!) hi = mid
    else lo = mid + 1
  }
  return data.items[lo]!
}
function facesOf(model: Model) {
  const data = list<Face>()
  for (const part of model.parts) {
    for (let index = 0; index < part.triangles.length; index += 3) {
      const i = part.triangles[index]!,
        j = part.triangles[index + 1]!,
        k = part.triangles[index + 2]!
      const a = v(part.positions, i),
        b = v(part.positions, j),
        c = v(part.positions, k)
      const normal = cross(sub(b, a), sub(c, a))
      append(data, { part, i, j, k, a, b, c, normal: unit(normal) }, Math.hypot(...normal) / 2)
    }
  }
  return data
}

type Edge = { face: Face; a: V; b: V; i: number; j: number; uses: number; direction: number; cosine: number }
const welded = (p: V) => p.map((x) => Math.round(x * 100000)).join(',')
function topology(faces: Face[]) {
  const edges = new Map<string, Edge>()
  for (const face of faces) {
    for (const [a, b, i, j] of [
      [face.a, face.b, face.i, face.j],
      [face.b, face.c, face.j, face.k],
      [face.c, face.a, face.k, face.i],
    ] as const) {
      const v1 = welded(a),
        v2 = welded(b)
      if (v1 === v2) continue
      const sign = v1 < v2 ? 1 : -1,
        key = sign === 1 ? v1 + '|' + v2 : v2 + '|' + v1
      const edge = edges.get(key)
      if (edge) {
        edge.uses++
        edge.direction += sign
        edge.cosine = Math.min(edge.cosine, dot(edge.face.normal, face.normal))
      } else edges.set(key, { face, a, b, i, j, uses: 1, direction: sign, cosine: 1 })
    }
  }
  return edges
}

function convexVolume(faces: Face[], model: Model, edges: Map<string, Edge>) {
  const parts = model.parts.filter((p) => p.triangles.length)
  if (
    parts.length !== 1 ||
    edges.size === 0 ||
    [...edges.values()].some((edge) => edge.uses !== 2 || edge.direction !== 0)
  )
    return undefined
  const part = parts[0]!
  const unique = new Map<string, V>()
  for (let i = 0; i < part.positions.length / 3; i++) {
    const p = v(part.positions, i)
    unique.set(welded(p), p)
  }
  if (faces.length * unique.size > 8_000_000) return undefined
  const center: V = [0, 0, 0]
  for (const p of unique.values()) {
    center[0] += p[0] / unique.size
    center[1] += p[1] / unique.size
    center[2] += p[2] / unique.size
  }
  const volumes = list<Face>()
  for (const face of faces) {
    const plane = dot(face.normal, sub(center, face.a))
    if (Math.abs(plane) < 0.00001) return undefined
    for (const p of unique.values())
      if (dot(face.normal, sub(p, face.a)) * Math.sign(plane) < -0.00004) return undefined
    append(
      volumes,
      face,
      Math.abs(dot(sub(face.a, center), cross(sub(face.b, center), sub(face.c, center)))) / 6,
    )
  }
  return volumes.total ? { center, volumes } : undefined
}

function blend(a: V, b: V, c: V, x: number, y: number, z: number): V {
  return [a[0] * x + b[0] * y + c[0] * z, a[1] * x + b[1] * y + c[1] * z, a[2] * x + b[2] * y + c[2] * z]
}
export function effectiveCount(settings: Sampling) {
  return Math.max(1, Math.min(500000, Math.round((settings.count * settings.density) / 100)))
}
export function makeCloud(count: number, seed: number, source: string, method: Sampling['method']): Cloud {
  return {
    positions: new Float32Array(count * 3),
    colors: new Float32Array(count * 3),
    normals: new Float32Array(count * 3),
    sizes: new Float32Array(count),
    seed,
    source,
    method,
  }
}

export function sampleModel(model: Model, s: Sampling): Cloud {
  const count = effectiveCount(s),
    rand = seededRandom(s.seed)
  const area = facesOf(model)
  const vertices = list<GeometryPart>()
  for (const part of model.parts) append(vertices, part, part.positions.length / 3)
  if (!vertices.total) throw Error('The source has no vertices.')
  const requested = s.method
  let method = requested,
    notice: string | undefined
  if (!area.total && requested !== 'Vertices') {
    method = 'Vertices'
    notice = 'This point-cloud source uses vertex sampling.'
  }
  const needsEdges = ['Volume', 'Edges', 'Edge emphasis'].includes(method)
  const topologyEdges = needsEdges ? topology(area.items) : undefined
  const edges = list<Edge>()
  if (method === 'Edges' || method === 'Edge emphasis') {
    const threshold = Math.cos((s.angle * Math.PI) / 180)
    for (const edge of topologyEdges!.values())
      if (edge.uses !== 2 || edge.cosine < threshold) append(edges, edge, Math.hypot(...sub(edge.a, edge.b)))
    if (!edges.total) {
      method = 'Uniform surface'
      notice = 'No edges meet this angle. Showing the surface instead.'
    }
  }
  const volume = method === 'Volume' ? convexVolume(area.items, model, topologyEdges!) : undefined
  if (method === 'Volume' && !volume) {
    method = 'Uniform surface'
    notice =
      'Volume requires one closed, consistently wound convex mesh within the volume budget. Showing the surface instead.'
  }
  const cloud = makeCloud(count, s.seed, model.name, method)
  cloud.notice = notice
  const sequenceOffset = rand()
  for (let index = 0; index < count; index++) {
    let point: V, color: V, normal: V
    if (method === 'Vertices') {
      const bucket = (index + (s.seed % vertices.total)) % vertices.total
      const part = pick(vertices, bucket / vertices.total)
      const partIndex = vertices.items.indexOf(part)
      const i = bucket - (vertices.cumulative[partIndex - 1] ?? 0)
      point = v(part.positions, i)
      color = v(part.colors, i)
      normal = unit(point)
    } else if (method === 'Edges' || (method === 'Edge emphasis' && index % 4 !== 0)) {
      const edge = pick(edges, rand()),
        t = rand()
      point = blend(edge.a, edge.b, edge.b, 1 - t, t, 0)
      color = blend(
        v(edge.face.part.colors, edge.i),
        v(edge.face.part.colors, edge.j),
        [0, 0, 0],
        1 - t,
        t,
        0,
      )
      normal = edge.face.normal
    } else {
      const stable = (sequenceOffset + index * 0.6180339887498949) % 1
      const areaIndex =
        method === 'Stratified surface'
          ? (index + rand()) / count
          : method === 'Uniform surface'
            ? stable
            : rand()
      const face = pick(volume?.volumes ?? area, areaIndex)
      normal = face.normal
      const root = Math.sqrt(rand()),
        q = rand()
      const a = 1 - root,
        b = root * (1 - q),
        c = root * q
      point = blend(face.a, face.b, face.c, a, b, c)
      color = blend(
        v(face.part.colors, face.i),
        v(face.part.colors, face.j),
        v(face.part.colors, face.k),
        a,
        b,
        c,
      )
      if (volume) {
        const radius = Math.cbrt(rand())
        point = blend(point, volume.center, volume.center, radius, 1 - radius, 0)
      }
      if (method === 'Radial') point = point.map((x) => x * (0.46 + root * 0.54)) as V
    }
    const offset = s.offset / 100 + (method === 'Shell' ? ((rand() - 0.5) * s.shell) / 100 : 0)
    const jitter = s.randomness / 260
    for (let axis = 0; axis < 3; axis++) {
      cloud.positions[index * 3 + axis] = point[axis]! + normal[axis]! * offset + (rand() - 0.5) * jitter
      cloud.colors[index * 3 + axis] = color[axis]!
      cloud.normals[index * 3 + axis] = normal[axis]!
    }
    cloud.sizes[index] = rand()
  }
  return cloud
}

const linear = (n: number) => {
  const x = n / 255
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
}
export function sampleRelief(relief: Relief, s: Sampling): Cloud {
  const { pixels, kind, depth, thickness, layers, spacing, invert, front, back, edge } = relief
  const pool = list<number>(),
    rand = seededRandom(s.seed)
  const stride = Math.max(1, Math.ceil(Math.sqrt((pixels.width * pixels.height) / 220000)))
  const pixelAlpha = (index: number) => pixels.data[index * 4 + 3] ?? 0
  const luminanceAt = (index: number) => {
    const p = index * 4
    return 0.2126 * pixels.data[p]! + 0.7152 * pixels.data[p + 1]! + 0.0722 * pixels.data[p + 2]!
  }
  const edgeAt = (i: number) => {
    const p = pixelAlpha(i),
      x = i % pixels.width
    return (
      Math.max(
        Math.abs(p - (x === 0 ? 0 : pixelAlpha(i - 1))),
        Math.abs(p - (x === pixels.width - 1 ? 0 : pixelAlpha(i + 1))),
        Math.abs(p - pixelAlpha(i - pixels.width)),
        Math.abs(p - pixelAlpha(i + pixels.width)),
      ) / 255
    )
  }
  for (let y = 0; y < pixels.height; y += stride)
    for (let x = 0; x < pixels.width; x += stride) {
      const i = y * pixels.width + x,
        alpha = pixelAlpha(i)
      if (alpha <= 28) continue
      const toneEdge =
        x > 0 && x + 1 < pixels.width && y > 0 && y + 1 < pixels.height
          ? Math.hypot(
              luminanceAt(i + 1) - luminanceAt(i - 1),
              luminanceAt(i + pixels.width) - luminanceAt(i - pixels.width),
            ) / 360.6
          : 0
      const emphasis = kind === 'Extrusion' ? edgeAt(i) : Math.max(toneEdge, edgeAt(i))
      append(pool, i, alpha * (1 + (emphasis * edge) / 12))
    }
  if (!pool.total) throw Error('The 2D source has no visible pixels.')
  const count = effectiveCount(s)
  const cloud = makeCloud(count, s.seed, '2.5D ' + kind, 'Stratified surface')
  const scale = 2.6 / Math.max(pixels.width, pixels.height)
  for (let index = 0; index < count; index++) {
    const i = pick(pool, (index + rand()) / count),
      p = i * 4
    const red = pixels.data[p]!,
      green = pixels.data[p + 1]!,
      blue = pixels.data[p + 2]!
    const luminance = (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255
    const x = ((i % pixels.width) + rand() * stride - pixels.width / 2) * scale
    const y = (pixels.height / 2 - Math.floor(i / pixels.width) - rand() * stride) * scale
    let z = ((luminance - 0.5) * depth) / 55
    const side = rand() < (front + back ? front / (front + back) : 0.5) ? 1 : -1
    if (kind === 'Extrusion' || kind === 'Image relief') {
      const volume = edgeAt(i) > 0.4 && rand() < edge / 100
      const fraction = volume ? rand() - 0.5 : side * 0.5
      z = (kind === 'Extrusion' ? 0 : z) + (fraction * thickness) / 55
    } else if (kind === 'Layered') {
      z += ((Math.floor(rand() * layers) - (layers - 1) / 2) * spacing) / 120
    }
    const jitter = s.randomness / 260
    cloud.positions.set(
      [x + (rand() - 0.5) * jitter, y + (rand() - 0.5) * jitter, (invert ? -z : z) + s.offset / 100],
      index * 3,
    )
    cloud.colors.set([linear(red), linear(green), linear(blue)], index * 3)
    cloud.normals[index * 3 + 2] = side
    cloud.sizes[index] = rand()
  }
  return cloud
}
