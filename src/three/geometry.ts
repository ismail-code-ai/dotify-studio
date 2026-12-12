import * as T from 'three'
import { seededRandom } from '../engines/procedural'
import { defaultGeometry, geometryCatalog } from './catalog'
import { geometryLimits, type GeometryInput, type GeometryPart, type Model } from './types'

type Vec = [number, number, number]
const tau = 2 * Math.PI

export function normalize(model: Model): Model {
  let vertices = 0,
    triangles = 0,
    bytes = 0
  const low = [Infinity, Infinity, Infinity],
    high = [-Infinity, -Infinity, -Infinity]
  if (!model.parts.length || model.parts.length > geometryLimits.parts)
    throw Error('Model mesh or point-cloud count is outside the supported limit.')
  for (const part of model.parts) {
    vertices += part.positions.length / 3
    triangles += part.triangles.length / 3
    bytes += part.positions.byteLength + part.triangles.byteLength + part.colors.byteLength
    if (
      !part.positions.length ||
      part.positions.length % 3 ||
      part.triangles.length % 3 ||
      part.colors.length !== part.positions.length
    )
      throw Error('Malformed geometry attributes.')
    if (part.triangles.some((index) => index >= part.positions.length / 3))
      throw Error('Triangle indices exceed the vertex buffer.')
    if (part.colors.some((value) => !Number.isFinite(value))) throw Error('Model contains invalid colors.')
    for (let i = 0; i < part.positions.length; i++) {
      const value = part.positions[i]!,
        axis = i % 3
      if (!Number.isFinite(value) || Math.abs(value) > 1e9)
        throw Error('Model contains invalid or excessively large coordinates.')
      low[axis] = Math.min(low[axis]!, value)
      high[axis] = Math.max(high[axis]!, value)
    }
  }
  if (
    vertices > geometryLimits.vertices ||
    triangles > geometryLimits.triangles ||
    bytes > geometryLimits.decodedBytes
  )
    throw Error('Model exceeds the geometry or decoded-memory budget.')
  const bounds: Vec = [high[0]! - low[0]!, high[1]! - low[1]!, high[2]! - low[2]!]
  const span = Math.max(...bounds)
  if (span <= 1e-12) throw Error('Model has no measurable extent.')
  const center = low.map((v, i) => (v + high[i]!) / 2)
  for (const part of model.parts) {
    for (let i = 0; i < part.positions.length; i++)
      part.positions[i] = ((part.positions[i]! - center[i % 3]!) * 2.55) / span
  }
  return { ...model, bounds }
}

export function geometryPart(geometry: T.BufferGeometry, name: string, color: string): GeometryPart {
  const position = geometry.getAttribute('position')
  const colors = geometry.getAttribute('color')
  const tint = new T.Color(color)
  const points = new Float32Array(position.count * 3)
  const rgb = new Float32Array(points.length)
  for (let i = 0; i < position.count; i++) {
    points[i * 3] = position.getX(i)
    points[i * 3 + 1] = position.getY(i)
    points[i * 3 + 2] = position.getZ(i)
    rgb[i * 3] = colors ? colors.getX(i) : tint.r
    rgb[i * 3 + 1] = colors ? colors.getY(i) : tint.g
    rgb[i * 3 + 2] = colors ? colors.getZ(i) : tint.b
  }
  const triangles = geometry.index
    ? Uint32Array.from(geometry.index.array)
    : Uint32Array.from({ length: position.count }, (_, i) => i)
  return { name, positions: points, colors: rgb, triangles }
}

function grid(uCount: number, vCount: number, fn: (u: number, v: number) => Vec) {
  const positions: number[] = [],
    indices: number[] = []
  for (let y = 0; y <= vCount; y++)
    for (let x = 0; x <= uCount; x++) {
      positions.push(...fn(x / uCount, y / vCount))
      if (x && y) {
        const a = y * (uCount + 1) + x
        indices.push(a - uCount - 2, a - uCount - 1, a, a - uCount - 2, a, a - 1)
      }
    }
  return new T.BufferGeometry()
    .setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    .setIndex(indices)
}

function tube(points: T.Vector3[], thickness: number, closed = false, resolution = 144) {
  return new T.TubeGeometry(new T.CatmullRomCurve3(points, closed), resolution, thickness, 12, closed)
}
function path(fn: (t: number) => Vec) {
  return Array.from({ length: 97 }, (_, i) => new T.Vector3(...fn(i / 96)))
}
function revolve(fn: (u: number, v: number) => Vec, n: number) {
  return grid(n, Math.max(10, n >> 1), (u, v) => fn(u * tau, v * Math.PI - Math.PI / 2))
}

export function procedural(input: GeometryInput): Model {
  const base = defaultGeometry(input.id)
  const { id } = base
  const settings = { ...base.values, ...input.values }
  const field = (key: string, fallback: number) => {
    const rule = geometryCatalog[id]!.params[key]
    const val = settings[key]
    return rule && Number.isFinite(val) ? Math.max(rule[2], Math.min(rule[3], val!)) : fallback
  }
  const n = Math.round(field('segments', 32)),
    r = field('radius', 1),
    w = field('width', 1.8),
    h = field('height', 2),
    d = field('depth', 1.6)
  const thick = field('tube', 0.18),
    twist = field('twist', 3),
    turns = field('turns', 3),
    amp = field('amplitude', 0.35),
    freq = field('frequency', 3)
  const rand = seededRandom(field('seed', 12))
  const parts: GeometryPart[] = []
  function add(g: T.BufferGeometry, name: string, color = '#ffb083') {
    parts.push(geometryPart(g, name, color))
    g.dispose()
  }
  switch (id) {
    case 'sphere':
      add(new T.SphereGeometry(r, n, n / 2), 'Sphere')
      break
    case 'cube':
      add(new T.BoxGeometry(w, h, d), 'Cube')
      break
    case 'torus':
      add(new T.TorusGeometry(r, thick, n, n * 3), 'Torus')
      break
    case 'cone':
    case 'pyramid':
      add(new T.ConeGeometry(r, h, id === 'pyramid' ? 4 : n), id)
      break
    case 'cylinder':
      add(new T.CylinderGeometry(r, r, h, n), 'Cylinder')
      break
    case 'icosahedron':
      add(new T.IcosahedronGeometry(r, field('detail', 0)), 'Icosahedron')
      break
    case 'octahedron':
      add(new T.OctahedronGeometry(r, field('detail', 0)), 'Octahedron')
      break
    case 'knot':
      add(new T.TorusKnotGeometry(r, thick * 0.57, n * 4, 16, 2, Math.max(3, twist * 2 - 1)), 'Knot')
      break
    case 'mobius':
      add(
        grid(n * 3, 10, (u, v) => {
          const a = u * tau,
            s = (v - 0.5) * thick * 2
          return [
            (r + s * Math.cos(a / 2)) * Math.cos(a),
            s * Math.sin(a / 2),
            (r + s * Math.cos(a / 2)) * Math.sin(a),
          ]
        }),
        'Möbius strip',
      )
      break
    case 'helix':
    case 'double':
    case 'spiral': {
      for (let strand = 0; strand < (id === 'double' ? 2 : 1); strand++)
        add(
          tube(
            path((t) => {
              const a = t * tau * turns + strand * Math.PI
              const radius = id === 'spiral' ? r * (0.15 + 0.85 * t) : r
              return [radius * Math.cos(a), h * (t - 0.5), radius * Math.sin(a)]
            }),
            thick * 0.32,
          ),
          'Strand ' + (strand + 1),
          strand ? '#70d5db' : '#ff9472',
        )
      if (id === 'double')
        for (let step = 0; step < 24; step++) {
          const t = step / 23,
            a = t * tau * turns
          const bridge = new T.CylinderGeometry(thick * 0.12, thick * 0.12, r * 2, 8)
          bridge.rotateZ(Math.PI / 2)
          bridge.rotateY(-a)
          bridge.translate(0, h * (t - 0.5), 0)
          add(bridge, 'Rung ' + (step + 1), '#f4d9b6')
        }
      break
    }
    case 'fibonacci':
    case 'galaxy': {
      const count = id === 'fibonacci' ? n * n * 3 : 14000
      const positions = new Float32Array(count * 3),
        colors = new Float32Array(count * 3)
      const warm = new T.Color('#fb915c'),
        cool = new T.Color('#807dff')
      for (let i = 0; i < count; i++) {
        const y = 1 - (2 * (i + 0.5)) / count,
          a = i * 2.399963229728653
        const radius = id === 'fibonacci' ? Math.sqrt(1 - y * y) * r : Math.sqrt(rand()) * r
        const angle =
          id === 'fibonacci'
            ? a
            : ((i % Math.round(twist)) * tau) / Math.round(twist) +
              (radius * turns * tau) / 2 +
              (rand() - 0.5) * 0.44
        const vertical =
          id === 'fibonacci' ? y * r : (rand() + rand() - 1) * thick * (1 - (radius / r) * 0.65)
        positions.set([Math.cos(angle) * radius, vertical, Math.sin(angle) * radius], i * 3)
        const rgb = warm.clone().lerp(cool, id === 'fibonacci' ? (y + 1) / 2 : radius / r)
        colors.set([rgb.r, rgb.g, rgb.b], i * 3)
      }
      parts.push({ name: geometryCatalog[id]!.name, positions, colors, triangles: new Uint32Array() })
      break
    }
    case 'super': {
      const exponent = field('detail', 0.55),
        p = (x: number) => Math.sign(x) * Math.abs(x) ** exponent
      add(
        revolve(
          (u, v) => [
            r * p(Math.cos(v)) * p(Math.cos(u)),
            r * p(Math.sin(v)),
            r * p(Math.cos(v)) * p(Math.sin(u)),
          ],
          n,
        ),
        'Superellipsoid',
      )
      break
    }
    case 'waves':
      add(
        grid(n, n, (u, v) => [
          (u - 0.5) * w,
          amp * Math.sin(u * tau * freq) * Math.cos((v * tau * freq) / 2),
          (v - 0.5) * d,
        ]),
        'Wave surface',
        '#65c8d1',
      )
      break
    case 'saturn': {
      add(new T.SphereGeometry(r * 0.65, n, n / 2), 'Planet', '#f08852')
      for (let i = 0; i < 4; i++)
        add(
          new T.TorusGeometry(r * (0.93 + i * 0.17), thick * 0.09, 8, n * 3)
            .rotateX(Math.PI * 0.43)
            .rotateZ(-0.3),
          'Ring ' + (i + 1),
          i % 2 ? '#f5d8ab' : '#e17448',
        )
      break
    }
    case 'orbital': {
      add(new T.SphereGeometry(r * 0.52, 32, 20), 'Nucleus', '#ffc28b')
      for (let i = 0; i < Math.round(twist); i++) {
        const ring = new T.TorusGeometry(r * (0.8 + i * 0.18), thick * 0.14, 8, 96)
        add(ring.rotateY(i * 0.84).rotateX(0.85), 'Orbit ' + (i + 1), '#a7acff')
        add(
          new T.SphereGeometry(r * 0.14, 20, 12).translate(
            Math.cos(i * 2) * r,
            Math.sin(i * 2) * r,
            i * 0.15,
          ),
          'Satellite ' + (i + 1),
          '#ec9968',
        )
      }
      break
    }
    case 'heart': {
      const outline = new T.Shape()
      for (let i = 0; i <= n * 3; i++) {
        const t = (i * tau) / (n * 3),
          x = r * Math.sin(t) ** 3
        const y =
          (r * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2)) / 17
        if (i) outline.lineTo(x, y)
        else outline.moveTo(x, y)
      }
      add(
        new T.ExtrudeGeometry(outline, {
          depth: thick,
          bevelEnabled: true,
          bevelSize: 0.085,
          bevelThickness: 0.08,
          bevelSegments: 3,
          steps: 1,
        }),
        'Heart',
        '#ff7292',
      )
      break
    }
    case 'sculpture': {
      for (let i = 0; i < 3; i++)
        add(
          tube(
            path((t) => {
              const a = t * tau
              return [
                r * Math.sin(a * turns + i * 2) * Math.cos(a),
                r * Math.sin(a * twist + i),
                r * Math.sin(a) * Math.cos(a * 2 + i),
              ]
            }).slice(0, -1),
            thick * 0.55,
            true,
          ),
          'Loop ' + (i + 1),
          ['#f48b57', '#aabbf7', '#ffb6b0'][i]!,
        )
      break
    }
    case 'ribbon':
      add(
        grid(n * 2, 12, (u, v) => {
          const angle = u * twist * Math.PI,
            s = (v - 0.5) * w
          return [s * Math.cos(angle), (u - 0.5) * h, s * Math.sin(angle)]
        }),
        'Ribbon',
        '#f79263',
      )
      break
    case 'tunnel':
      add(
        grid(n * 2, n, (u, v) => {
          const a = u * tau,
            q = r * (1 + amp * 0.5 * Math.cos(v * tau * turns + a * 3))
          return [q * Math.cos(a), q * Math.sin(a), (v - 0.5) * d * 2]
        }),
        'Tunnel',
        '#766bff',
      )
      break
    case 'blob': {
      const phase = rand() * tau
      add(
        revolve((u, v) => {
          const radius = r * (1 + amp * 0.45 * Math.sin(u * freq + phase) * Math.cos(v * freq) * Math.cos(v))
          return [
            radius * Math.cos(v) * Math.cos(u),
            radius * Math.sin(v),
            radius * Math.cos(v) * Math.sin(u),
          ]
        }, n),
        'Organic blob',
        '#a8e6c2',
      )
      break
    }
  }
  return { name: geometryCatalog[id]!.name, bytes: 0, parts }
}
