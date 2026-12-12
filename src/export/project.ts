import { channels, curves, effects, recipe, type Project } from '../motion/model'
import type { Scene } from './scene'
const limit = 48 * 1024 * 1024
function encode(data: Float32Array) {
  const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
  let text = ''
  for (let i = 0; i < bytes.length; i += 24576)
    text += btoa(String.fromCharCode(...bytes.subarray(i, i + 24576)))
  return text
}
export function serialize(scene: Scene) {
  return JSON.stringify(scene, (_, v) => (v instanceof Float32Array ? { float32: encode(v) } : v))
}
function check(condition: unknown): asserts condition {
  if (!condition) throw Error('Invalid or oversized Dotify project')
}
function validateMotion(p: Project) {
  function verify(value: unknown, template: unknown) {
    if (Array.isArray(template)) {
      check(Array.isArray(value) && value.length === template.length)
      template.forEach((v, i) => verify(value[i], v))
    } else if (typeof template === 'object' && template) {
      check(value && typeof value === 'object')
      for (const [key, v] of Object.entries(template)) verify(Reflect.get(value as object, key), v)
    } else check(typeof template === typeof value)
  }
  const base = recipe(0)
  verify({ ...p, tracks: [] }, { ...base, tracks: [] })
  check(
    curves.includes(p.ease) &&
      ['Perspective', 'Orthographic'].includes(p.projection) &&
      p.scroll.distance <= 100000 &&
      p.scroll.smooth >= 0 &&
      p.scroll.smooth <= 10 &&
      p.scroll.start >= 0 &&
      p.scroll.end <= 100 &&
      p.size > 0 &&
      p.size <= 100 &&
      p.bezier.every((x) => Math.abs(x) <= 10),
  )
  check(
    p.version === 1 &&
      p.duration >= 1 &&
      p.duration <= 120 &&
      p.stagger >= 0 &&
      p.stagger < 1 &&
      p.from >= 0 &&
      p.to > p.from &&
      p.to <= p.duration + 0.0001 &&
      p.pointer.radius > 0 &&
      p.scroll.end > p.scroll.start &&
      p.scroll.distance > 0 &&
      p.fps > 0 &&
      p.speed > 0 &&
      /^#[a-f0-9]{6}$/i.test(p.tint),
  )
  check(Array.isArray(p.tracks) && p.tracks.length && p.tracks.length <= 32)
  for (const track of p.tracks) {
    verify(track, base.tracks[0])
    check(
      track.keys &&
        !Array.isArray(track.keys) &&
        Math.abs(track.strength) <= 100 &&
        Math.abs(track.cycles) <= 1000,
    )
    check(
      [...effects, 'Morph', 'Transform'].includes(track.effect) &&
        track.end > track.start &&
        track.start >= 0 &&
        track.end <= p.duration + 0.0001,
    )
    for (const [name, keys] of Object.entries(track.keys)) {
      check(channels.includes(name) && Array.isArray(keys) && keys.length <= 1000)
      let last = -1
      for (const k of keys) {
        check(
          typeof k.at === 'number' &&
            k.at >= 0 &&
            k.at <= p.duration + 0.001 &&
            k.at > last &&
            typeof k.value === 'number' &&
            Math.abs(k.value) <= (name === 'Color' ? 16777215 : 100000) &&
            curves.includes(k.ease),
        )
        last = k.at
      }
    }
  }
}
export function parseProject(text: string): Scene {
  check(text.length <= limit)
  // Bound JSON structure before the parser constructs any potentially huge arrays.
  let quoted = false,
    depth = 0,
    entries = 0
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted && ch === '\\') {
      i++
      continue
    }
    if (ch === '"') {
      quoted = !quoted
      continue
    }
    if (quoted) continue
    if (ch === '[' || ch === '{') check(++depth <= 32)
    if (ch === ']' || ch === '}') depth--
    if (ch === ',') check(++entries <= 100000)
  }
  let total = 0,
    nodes = 0
  const scene = JSON.parse(text, (key, v) => {
    check(!['__proto__', 'constructor', 'prototype'].includes(key) && ++nodes < 100000)
    if (typeof v === 'string' && key !== 'float32') check(v.length <= 65536)
    if (typeof v === 'number') check(Number.isFinite(v) && Math.abs(v) <= 2 ** 32)
    if (v && typeof v === 'object' && 'float32' in v) {
      check(typeof v.float32 === 'string')
      check(Object.keys(v).length === 1 && v.float32.length <= 8 * 1024 * 1024)
      const raw = atob(v.float32)
      total += raw.length
      check(total <= 36 * 1024 * 1024 && raw.length % 4 === 0)
      const array = new Float32Array(raw.length / 4),
        bytes = new Uint8Array(array.buffer)
      for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
      check(array.every((x) => Number.isFinite(x) && Math.abs(x) <= 1e6))
      return array
    }
    return v
  })
  if (scene?.version !== 1) throw Error('Unsupported .dotify version. Use schema 1.')
  check(
    ['Motion', 'Spatial', 'Planar', 'Procedural'].includes(scene.kind) &&
      typeof scene.shape === 'string' &&
      typeof scene.background === 'string' &&
      /^#[a-f0-9]{6}$/i.test(scene.background) &&
      typeof scene.aspect === 'number' &&
      scene.aspect > 0 &&
      scene.aspect < 10000 &&
      typeof scene.time === 'number',
  )
  check(
    ['circle', 'cross', 'square', 'ring', 'diamond', 'soft glow'].includes(scene.shape.toLowerCase()) &&
      scene.time >= 0 &&
      scene.time <= 120,
  )
  check(scene.transparent === undefined || typeof scene.transparent === 'boolean')
  check(scene.kind === 'Spatial' ? !!scene.matrix : scene.matrix === undefined)
  const n = scene.a?.sizes?.length
  check(n > 0 && n <= 500000)
  function buffer(a: unknown, len: number) {
    check(a instanceof Float32Array && a.length === len)
  }
  for (const a of scene.kind === 'Motion' ? [scene.a, scene.b] : [scene.a]) {
    buffer(a.sizes, n)
    buffer(a.positions, 3 * n)
    buffer(a.colors, 3 * n)
    check(a.sizes.every((x: number) => x >= 0))
  }
  if (scene.alpha !== undefined) {
    buffer(scene.alpha, n)
    check(scene.alpha.every((x: number) => x >= 0 && x <= 1))
  }
  if (scene.normals !== undefined) buffer(scene.normals, n * 3)
  if (scene.matrix)
    check(
      Array.isArray(scene.matrix) &&
        scene.matrix.length === 16 &&
        scene.matrix.every(Number.isFinite) &&
        [3, 7, 11, 15].some((i) => scene.matrix[i] !== 0),
    )
  if (scene.kind === 'Motion') {
    validateMotion(scene.project)
    check(scene.project.count === n && scene.time <= scene.project.duration)
  } else check(!scene.project && !scene.b)
  return scene
}
