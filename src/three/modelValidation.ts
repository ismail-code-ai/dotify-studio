import { geometryLimits } from './types'

const decoder = new TextDecoder('utf-8', { fatal: true })
const number = (value: unknown, limit = geometryLimits.bytes) =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= limit
type Json = Record<string, unknown>
function record(value: unknown): Json {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Invalid glTF object.')
  return value as Json
}
function entries(value: unknown, limit: number): Json[] {
  if (value === undefined) return []
  if (!Array.isArray(value) || value.length > limit) throw Error('glTF exceeds a structural limit.')
  return value.map(record)
}
const oneOf = (value: unknown, allowed: readonly unknown[]) => allowed.includes(value)
const base64 = /^data:application\/(?:octet-stream|gltf-buffer);base64,([a-z0-9+/]+={0,2})$/i

export function validateGltf(buffer: ArrayBuffer, binary: boolean) {
  let raw: string,
    binaryBytes = 0
  if (binary) {
    if (buffer.byteLength < 20) throw Error('Invalid GLB header.')
    const view = new DataView(buffer)
    if (
      view.getUint32(0, true) !== 0x46546c67 ||
      view.getUint32(4, true) !== 2 ||
      view.getUint32(8, true) !== buffer.byteLength
    )
      throw Error('Invalid GLB header.')
    const jsonLength = view.getUint32(12, true)
    if (
      view.getUint32(16, true) !== 0x4e4f534a ||
      jsonLength % 4 ||
      20 + jsonLength > buffer.byteLength ||
      jsonLength > 4 * 1024 * 1024
    )
      throw Error('Invalid GLB JSON chunk.')
    const end = 20 + jsonLength
    raw = decoder.decode(new Uint8Array(buffer, 20, jsonLength))
    if (end < buffer.byteLength) {
      if (end + 8 > buffer.byteLength || view.getUint32(end + 4, true) !== 0x004e4942)
        throw Error('Invalid GLB binary chunk.')
      binaryBytes = view.getUint32(end, true)
      if (binaryBytes % 4 || end + 8 + binaryBytes !== buffer.byteLength)
        throw Error('Invalid GLB binary length.')
    }
  } else raw = decoder.decode(buffer)
  const data = record(JSON.parse(raw))
  if (record(data.asset).version !== '2.0') throw Error('Only glTF 2.0 is supported.')
  for (const field of [
    'extensionsUsed',
    'extensionsRequired',
    'animations',
    'skins',
    'images',
    'textures',
    'samplers',
  ]) {
    const value = data[field]
    if (value !== undefined && (!Array.isArray(value) || value.length))
      throw Error(
        'Use static glTF without compression, skins, animations, extensions or textures. Material and vertex colors are supported.',
      )
  }
  // GLTFLoader can resolve URLs only through buffer URIs in the supported subset.
  // The loading manager independently rejects every non-data URL.
  const buffers = entries(data.buffers, 20)
  if (!buffers.length) throw Error('glTF has no geometry buffers.')
  let decoded = 0
  buffers.forEach((entry, i) => {
    const { byteLength, uri } = entry
    if (!number(byteLength) || byteLength === 0) throw Error('Invalid glTF buffer size.')
    if (binary && i === 0 && uri === undefined) {
      if (binaryBytes < (byteLength as number) || binaryBytes - (byteLength as number) > 3)
        throw Error('GLB buffer size does not match the binary chunk.')
    } else {
      const match = typeof uri === 'string' ? base64.exec(uri) : null
      if (!match) throw Error('External glTF resources are blocked. Use GLB or embedded data buffers.')
      const payload = match[1]!,
        trailing = payload.endsWith('==') ? 2 : payload.endsWith('=') ? 1 : 0
      if (payload.length % 4 || (payload.length / 4) * 3 - trailing !== byteLength)
        throw Error('Embedded glTF buffer length does not match its declaration.')
    }
    decoded += byteLength as number
  })
  const views = entries(data.bufferViews, 500)
  for (const view of views) {
    const { buffer: index, byteOffset = 0, byteLength, byteStride } = view
    if (
      !number(index, buffers.length - 1) ||
      !number(byteOffset) ||
      !number(byteLength) ||
      (byteOffset as number) + (byteLength as number) > (buffers[index as number]!.byteLength as number) ||
      (byteStride !== undefined &&
        (!number(byteStride, 252) || (byteStride as number) < 4 || (byteStride as number) % 4))
    )
      throw Error('glTF buffer view is outside its declared range.')
  }
  const accessor = entries(data.accessors, 500)
  for (const item of accessor) {
    const { bufferView, count, type, componentType, byteOffset = 0, sparse } = item
    if (
      sparse ||
      !number(bufferView, views.length - 1) ||
      !number(count, geometryLimits.triangles * 3) ||
      count === 0 ||
      !number(byteOffset) ||
      !oneOf(type, ['SCALAR', 'VEC2', 'VEC3', 'VEC4']) ||
      !oneOf(componentType, [5120, 5121, 5122, 5123, 5125, 5126])
    )
      throw Error('Unsupported or malformed glTF accessor.')
    const width = type === 'SCALAR' ? 1 : Number(String(type).at(-1))
    const component =
      componentType === 5120 || componentType === 5121
        ? 1
        : componentType === 5122 || componentType === 5123
          ? 2
          : 4
    const row = width * component,
      view = views[bufferView as number]!
    const stride = (view.byteStride as number | undefined) ?? row
    if (
      stride < row ||
      (byteOffset as number) + ((count as number) - 1) * stride + row > (view.byteLength as number)
    )
      throw Error('glTF accessor exceeds its buffer view.')
    decoded += (count as number) * row
  }
  const meshes = entries(data.meshes, geometryLimits.parts)
  let primitiveCount = 0,
    vertices = 0,
    triangles = 0
  const primitives = meshes.map((mesh) =>
    entries(mesh.primitives, geometryLimits.parts).map((primitive) => {
      if (primitive.targets || primitive.extensions || !oneOf(primitive.mode ?? 4, [0, 4]))
        throw Error('Only points and static triangle primitives are supported.')
      const attrs = record(primitive.attributes)
      if (!number(attrs.POSITION, accessor.length - 1)) throw Error('glTF POSITION accessor is required.')
      const pos = accessor[attrs.POSITION as number]!
      if (pos.type !== 'VEC3' || pos.componentType !== 5126)
        throw Error('glTF positions must be floating-point vectors.')
      for (const [key, value] of Object.entries(attrs)) {
        if (
          !number(value, accessor.length - 1) ||
          !['POSITION', 'NORMAL', 'TANGENT', 'TEXCOORD_0', 'TEXCOORD_1', 'COLOR_0'].includes(key) ||
          accessor[value as number]!.count !== pos.count
        )
          throw Error('Invalid or unsupported glTF vertex attributes.')
      }
      let count = pos.count as number
      if (primitive.indices !== undefined) {
        if (!number(primitive.indices, accessor.length - 1) || primitive.mode === 0)
          throw Error('Invalid glTF indices.')
        const index = accessor[primitive.indices as number]!
        if (index.type !== 'SCALAR' || !oneOf(index.componentType, [5121, 5123, 5125]))
          throw Error('Invalid glTF index type.')
        count = index.count as number
      }
      if ((primitive.mode ?? 4) === 4 && count % 3)
        throw Error('Triangle index count must be divisible by three.')
      return { vertices: pos.count as number, triangles: primitive.mode === 0 ? 0 : count / 3 }
    }),
  )
  const nodes = entries(data.nodes, 256)
  const visited = new Set<number>()
  const visit = (id: unknown, depth: number) => {
    if (!number(id, nodes.length - 1) || depth > 32 || visited.has(id as number))
      throw Error('glTF scene graph is cyclic, shared or too deep.')
    visited.add(id as number)
    const node = nodes[id as number]!
    if (node.skin !== undefined || node.weights || node.extensions || node.camera !== undefined)
      throw Error('Only static glTF nodes are supported.')
    for (const [key, size] of [
      ['matrix', 16],
      ['translation', 3],
      ['rotation', 4],
      ['scale', 3],
    ] as const) {
      const value = node[key]
      if (
        value !== undefined &&
        (!Array.isArray(value) ||
          value.length !== size ||
          value.some((x) => typeof x !== 'number' || !Number.isFinite(x) || Math.abs(x) > 1e6))
      )
        throw Error('Malformed glTF transform.')
    }
    if (node.mesh !== undefined) {
      if (!number(node.mesh, meshes.length - 1)) throw Error('Invalid glTF mesh index.')
      for (const p of primitives[node.mesh as number]!) {
        primitiveCount++
        vertices += p.vertices
        triangles += p.triangles
      }
    }
    if (node.children !== undefined) {
      if (!Array.isArray(node.children) || node.children.length > 256) throw Error('Invalid glTF children.')
      for (const child of node.children) visit(child, depth + 1)
    }
  }
  const scenes = entries(data.scenes, 1)
  if (data.scene !== undefined && data.scene !== 0) throw Error('Only a single glTF scene is supported.')
  if (!scenes.length || !Array.isArray(scenes[0]!.nodes) || scenes[0]!.nodes.length > 256)
    throw Error('Invalid or missing glTF scene.')
  for (const node of scenes[0]!.nodes) visit(node, 0)
  if (visited.size !== nodes.length) throw Error('Remove unused glTF nodes and export one complete scene.')
  if (
    !primitiveCount ||
    primitiveCount > geometryLimits.parts ||
    vertices > geometryLimits.vertices ||
    triangles > geometryLimits.triangles ||
    decoded + vertices * 24 + triangles * 12 > geometryLimits.decodedBytes
  )
    throw Error('glTF exceeds the mesh, geometry or decoded-memory budget.')
  return binary ? buffer : raw
}

const plyTypes: Record<
  string,
  { size: number; integer: boolean; read: (view: DataView, offset: number, little: boolean) => number }
> = {
  char: { size: 1, integer: true, read: (v, o) => v.getInt8(o) },
  uchar: { size: 1, integer: true, read: (v, o) => v.getUint8(o) },
  short: { size: 2, integer: true, read: (v, o, l) => v.getInt16(o, l) },
  ushort: { size: 2, integer: true, read: (v, o, l) => v.getUint16(o, l) },
  int: { size: 4, integer: true, read: (v, o, l) => v.getInt32(o, l) },
  uint: { size: 4, integer: true, read: (v, o, l) => v.getUint32(o, l) },
  float: { size: 4, integer: false, read: (v, o, l) => v.getFloat32(o, l) },
  double: { size: 8, integer: false, read: (v, o, l) => v.getFloat64(o, l) },
}
const alias: Record<string, string> = {
  int8: 'char',
  uint8: 'uchar',
  int16: 'short',
  uint16: 'ushort',
  int32: 'int',
  uint32: 'uint',
  float32: 'float',
  float64: 'double',
}
export function validatePly(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer)
  const prefix = new TextDecoder().decode(bytes.subarray(0, 16384))
  const end = /end_header\r?\n/.exec(prefix)
  if (!end || !/^ply\r?\n/.test(prefix)) throw Error('Invalid PLY header.')
  const header = prefix.slice(0, end.index)
  if (/[^\t\n\r -~]/.test(header)) throw Error('PLY header must use ASCII.')
  const start = end.index + end[0].length
  const rows = header.trim().split(/\r?\n/)
  const format = rows[1]?.trim().split(/\s+/)
  if (
    format?.[0] !== 'format' ||
    !oneOf(format[1], ['ascii', 'binary_little_endian', 'binary_big_endian']) ||
    format[2] !== '1.0'
  )
    throw Error('Unsupported PLY format.')
  const elements: {
    name: string
    count: number
    properties: { type: (typeof plyTypes)[string]; list?: (typeof plyTypes)[string]; name: string }[]
  }[] = []
  for (const row of rows.slice(2)) {
    const [tag, a, b, c, d] = row.trim().split(/\s+/)
    if (tag === 'comment' || tag === 'obj_info') continue
    if (tag === 'element') {
      if (
        !oneOf(a, ['vertex', 'face']) ||
        elements.some((x) => x.name === a) ||
        !number(Number(b), geometryLimits.vertices) ||
        !/^[0-9]+$/.test(b ?? '')
      )
        throw Error('Unsupported PLY element or count.')
      elements.push({ name: a!, count: Number(b), properties: [] })
    } else if (tag === 'property') {
      const item = elements.at(-1)
      const type = plyTypes[alias[(a === 'list' ? c : a)!] ?? (a === 'list' ? c : a)!]
      const list = a === 'list' ? plyTypes[alias[b!] ?? b!] : undefined
      if (
        !item ||
        !type ||
        item.properties.length >= 24 ||
        (a === 'list' &&
          (item.name !== 'face' ||
            !list?.integer ||
            !type.integer ||
            !oneOf(d, ['vertex_indices', 'vertex_index'])))
      )
        throw Error('Unsupported PLY property.')
      item.properties.push({ type, list, name: (a === 'list' ? d : b)! })
    } else throw Error('Invalid PLY header line.')
  }
  const vertex = elements.find((x) => x.name === 'vertex')
  if (!vertex?.count || !['x', 'y', 'z'].every((k) => vertex.properties.some((p) => p.name === k)))
    throw Error('PLY is missing vertex coordinates.')
  const ascii = format[1] === 'ascii',
    little = format[1] === 'binary_little_endian'
  const text = ascii ? decoder.decode(bytes.subarray(start)).matchAll(/\S+/g) : undefined
  const view = new DataView(buffer)
  let position = ascii ? 0 : start
  const take = (type: (typeof plyTypes)[string]) => {
    if (!ascii && position + type.size > buffer.byteLength) throw Error('Truncated binary PLY.')
    const raw = ascii ? text!.next().value?.[0] : undefined
    const value = ascii ? Number(raw) : type.read(view, position, little)
    position += ascii ? 1 : type.size
    if (!Number.isFinite(value) || (type.integer && !Number.isInteger(value)))
      throw Error('Invalid PLY data value.')
    return value
  }
  let triangles = 0
  for (const element of elements)
    for (let i = 0; i < element.count; i++)
      for (const property of element.properties) {
        if (property.list) {
          const count = take(property.list)
          if (count < 3 || count > 4) throw Error('Invalid or oversized PLY face.')
          triangles += count - 2
          if (triangles > geometryLimits.triangles) throw Error('PLY exceeds the triangle limit.')
          for (let k = 0; k < count; k++) {
            const j = take(property.type)
            if (j < 0 || j >= vertex.count) throw Error('PLY face index is out of bounds.')
          }
        } else take(property.type)
      }
  if (ascii ? !text!.next().done : position !== buffer.byteLength)
    throw Error('PLY data does not match the header.')
}

export function validateObj(buffer: ArrayBuffer) {
  const result = decoder.decode(buffer)
  let vertices = 0,
    triangles = 0
  for (const line of result.split(/\r?\n/)) {
    const [type, ...values] = line.split('#', 1)[0]!.trim().split(/\s+/)
    if (type === 'mtllib') throw Error('External OBJ material libraries are blocked.')
    if (type === 'v') {
      if (![3, 4, 6, 7].includes(values.length) || values.some((v) => !Number.isFinite(Number(v))))
        throw Error('Malformed OBJ vertex.')
      vertices++
    } else if (type === 'f') {
      if (
        values.length < 3 ||
        values.length > 32 ||
        values.some((ref) => !/^[-]?[1-9]\d*(?:\/(?:-?[1-9]\d*)?(?:\/-?[1-9]\d*)?)?$/.test(ref))
      )
        throw Error('Malformed OBJ face.')
      triangles += values.length - 2
    } else if (!['', 'o', 'g', 'vn', 'vt', 's', 'usemtl'].includes(type ?? ''))
      throw Error('Unsupported OBJ statement.')
    if (vertices > geometryLimits.vertices || triangles > Math.floor(geometryLimits.vertices / 3))
      throw Error('OBJ exceeds the expanded geometry limit.')
  }
  if (!vertices || !triangles) throw Error('OBJ has no supported triangle faces.')
  return result
}

export function validateStl(buffer: ArrayBuffer) {
  if (buffer.byteLength >= 84) {
    const count = new DataView(buffer).getUint32(80, true)
    if (count * 50 + 84 === buffer.byteLength) {
      if (!count || count * 3 > geometryLimits.vertices) throw Error('STL exceeds the triangle budget.')
      return
    }
  }
  const text = decoder.decode(buffer).trim()
  if (!/^solid(?:\s|$)/i.test(text) || !/endsolid[^\r\n]*$/i.test(text)) throw Error('Malformed STL.')
  const facets = text.match(/\bfacet\s+normal\b/gi)?.length ?? 0
  if (!facets || facets * 3 > geometryLimits.vertices || text.match(/\bvertex\b/gi)?.length !== facets * 3)
    throw Error('Invalid ASCII STL facets.')
}
