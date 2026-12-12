import { sample, path } from './render'
import type { Options, Scene } from './scene'
export function svg(scene: Scene, o: Options) {
  const { width: w, height: h } = o,
    frame = sample(scene, o, o.time)
  if (frame.n > 100000) throw Error('SVG limit is 100,000 particles. Lower the count or use PNG.')
  const shape = (o.shape === 'Source' ? scene.shape : o.shape).toLowerCase()
  let xml =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    w +
    '" height="' +
    h +
    '" viewBox="0 0 ' +
    w +
    ' ' +
    h +
    '">'
  if (o.mode === 'Gradient')
    xml +=
      '<defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="' +
      o.background +
      '"/><stop offset="1" stop-color="' +
      o.second +
      '"/></linearGradient></defs>'
  if (o.mode !== 'Transparent')
    xml +=
      '<rect width="100%" height="100%" fill="' + (o.mode === 'Gradient' ? 'url(#bg)' : o.background) + '"/>'
  const groups = new Map<string, string[]>()
  for (let i = 0; i < frame.n; i++) {
    const { u, v, r, color, alpha } = frame.at(i)
    if (!(r > 0)) continue
    const style = ' fill="' + color + '" opacity="' + alpha.toFixed(4) + '"'
    const tag = '<path fill-rule="evenodd" d="' + path(shape, u, v, r, o.precision) + '"'
    if (o.group) {
      if (!groups.has(style)) groups.set(style, [])
      groups.get(style)!.push(tag + '/>')
    } else xml += tag + style + '/>'
  }
  for (const [style, tags] of groups) xml += '<g' + style + '>' + tags.join('') + '</g>'
  return xml + '</svg>'
}
export function cloud(scene: Scene, o: Options, format: string) {
  const frame = sample(scene, o, o.time),
    n = frame.n
  const min = [Infinity, Infinity, Infinity],
    max = min.map(() => -Infinity)
  if (o.center)
    for (let i = 0; i < n; i++) {
      const { x, y, z } = frame.at(i)
      ;[x, y, z].forEach((v, k) => {
        min[k] = Math.min(v, min[k]!)
        max[k] = Math.max(v, max[k]!)
      })
    }
  const center = min.map((v, i) => (o.center ? (v + max[i]!) / 2 : 0))
  const positions = new Float32Array(n * 3),
    colors = new Uint8Array(n * 4)
  const lines: string[] = []
  const normals = scene.normals
  for (let i = 0; i < n; i++) {
    const { x, y, z, color, id, r, alpha } = frame.at(i)
    const normal = normals ? Array.from(normals.subarray(id * 3, id * 3 + 3)) : []
    const coords = [x, y, z].map((v, k) => (v - center[k]!) * o.units)
    if (o.axis === 'Z up')
      for (const vec of [coords, normal]) if (vec.length) [vec[1], vec[2]] = [-vec[2]!, vec[1]!]
    const rgb = [1, 3, 5].map((j) => parseInt(color.slice(j, j + 2), 16))
    const rgba = [...rgb, Math.round(255 * alpha)]
    if (format === 'GLB') {
      positions.set(coords, 3 * i)
      colors.set(rgba, 4 * i)
      continue
    }
    const xyz = coords.map((v) => +v.toFixed(o.precision))
    if (format === 'JSON') lines.push(JSON.stringify({ id, xyz, rgba, size: r, normal }))
    else
      lines.push(
        (format === 'XYZ' ? [...xyz, ...rgb] : [...xyz, ...rgba, r, id, ...normal]).join(
          format === 'CSV' ? ',' : ' ',
        ),
      )
  }
  if (format === 'GLB') return glb(positions, colors)
  if (format === 'JSON') return '[' + lines.join(',') + ']'
  if (format === 'CSV') lines.unshift('x,y,z,red,green,blue,alpha,radius,id' + (normals ? ',nx,ny,nz' : ''))
  if (format === 'PLY')
    lines.unshift(
      [
        'ply',
        'format ascii 1.0',
        'element vertex ' + n,
        ...[
          'float x',
          'float y',
          'float z',
          'uchar red',
          'uchar green',
          'uchar blue',
          'uchar alpha',
          'float radius',
          'uint id',
          ...(normals ? ['float nx', 'float ny', 'float nz'] : []),
        ].map((s) => 'property ' + s),
        'end_header',
      ].join('\n'),
    )
  return lines.join('\n') + '\n'
}
function glb(pos: Float32Array, colors: Uint8Array) {
  const count = pos.length / 3,
    min = [Infinity, Infinity, Infinity],
    max = min.map(() => -Infinity)
  pos.forEach((v, i) => {
    const k = i % 3
    min[k] = Math.min(min[k]!, v)
    max[k] = Math.max(max[k]!, v)
  })
  const size = pos.byteLength + colors.byteLength
  const json = JSON.stringify({
    asset: { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ mode: 0, attributes: { POSITION: 0, COLOR_0: 1 } }] }],
    buffers: [{ byteLength: size }],
    bufferViews: [
      { buffer: 0, byteLength: pos.byteLength },
      { buffer: 0, byteOffset: pos.byteLength, byteLength: colors.byteLength },
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count, type: 'VEC3', min, max },
      { bufferView: 1, componentType: 5121, normalized: true, count, type: 'VEC4' },
    ],
  })
  const text = new TextEncoder().encode(json.padEnd(Math.ceil(json.length / 4) * 4))
  const length = 28 + size + text.length
  const bytes = new Uint8Array(length)
  new Uint32Array(bytes.buffer, 0, 5).set([0x46546c67, 2, length, text.length, 0x4e4f534a])
  bytes.set(text, 20)
  new Uint32Array(bytes.buffer, 20 + text.length, 2).set([size, 0x004e4942])
  bytes.set(new Uint8Array(pos.buffer), 28 + text.length)
  bytes.set(colors, length - colors.length)
  return bytes
}
