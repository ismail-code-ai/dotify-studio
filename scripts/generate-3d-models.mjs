import { Buffer } from 'node:buffer'
import { mkdir, writeFile } from 'node:fs/promises'
import { BoxGeometry, CylinderGeometry, IcosahedronGeometry, Vector3 } from 'three'

await mkdir('public/models', { recursive: true })
const parts = [
  { name: 'Left pier', size: [0.42, 2.4, 0.7], at: [-0.98, 0, 0] },
  { name: 'Right pier', size: [0.42, 2.4, 0.7], at: [0.98, 0, 0] },
  { name: 'Lintel', size: [2.4, 0.48, 0.95], at: [0, 1.33, 0] },
  { name: 'Lower plinth', size: [2.8, 0.25, 1], at: [0, -1.32, 0] },
  { name: 'Inset roof', size: [2.62, 0.16, 1.08], at: [0, 1.64, -0.05] },
]
const chunks = [],
  views = [],
  accessors = [],
  meshes = []
let offset = 0
for (const part of parts) {
  const box = new BoxGeometry(...part.size)
  const vertices = Buffer.from(box.attributes.position.array.buffer)
  const indices = Buffer.from(box.index.array.buffer)
  const p = views.length
  for (const data of [vertices, indices]) {
    views.push({ buffer: 0, byteOffset: offset, byteLength: data.byteLength })
    chunks.push(data)
    offset += data.byteLength
  }
  accessors.push(
    {
      bufferView: p,
      componentType: 5126,
      count: 24,
      type: 'VEC3',
      min: part.size.map((x) => -x / 2),
      max: part.size.map((x) => x / 2),
    },
    { bufferView: p + 1, componentType: 5123, count: 36, type: 'SCALAR' },
  )
  meshes.push({
    name: part.name,
    primitives: [{ attributes: { POSITION: p }, indices: p + 1, material: meshes.length % 2 }],
  })
  box.dispose()
}
const root = {
  asset: { version: '2.0', generator: 'DOTIFY original geometry' },
  scene: 0,
  scenes: [{ nodes: [0] }],
  nodes: [
    { name: 'Gallery arch', rotation: [0, 0.12, 0, 0.9927739], children: parts.map((_, i) => i + 1) },
    ...parts.map((part, i) => ({ name: part.name, mesh: i, translation: part.at })),
  ],
  meshes,
  accessors,
  bufferViews: views,
  buffers: [{ byteLength: offset }],
  materials: [
    { pbrMetallicRoughness: { baseColorFactor: [0.78, 0.34, 0.19, 1] } },
    { pbrMetallicRoughness: { baseColorFactor: [0.92, 0.72, 0.53, 1] } },
  ],
}
const text = Buffer.from(JSON.stringify(root))
const padded = Buffer.alloc(Math.ceil(text.length / 4) * 4, 0x20)
text.copy(padded)
const header = Buffer.alloc(20)
header.write('glTF')
header.writeUInt32LE(2, 4)
header.writeUInt32LE(28 + padded.length + offset, 8)
header.writeUInt32LE(padded.length, 12)
header.write('JSON', 16)
const chunk = Buffer.alloc(8)
chunk.writeUInt32LE(offset)
chunk.write('BIN\0', 4)
await writeFile('public/models/arch.glb', Buffer.concat([header, padded, chunk, ...chunks]))
await writeFile(
  'public/models/arch.gltf',
  JSON.stringify({
    ...root,
    buffers: [
      {
        ...root.buffers[0],
        uri: 'data:application/octet-stream;base64,' + Buffer.concat(chunks).toString('base64'),
      },
    ],
  }),
)

const car = [
  ['Chassis', new BoxGeometry(2.8, 0.32, 1.18).translate(0, -0.12, 0)],
  ['Cab', new BoxGeometry(1.23, 0.46, 0.93).rotateZ(-0.09).translate(-0.2, 0.27, 0)],
  ['Hood', new BoxGeometry(0.85, 0.19, 1.04).translate(0.92, 0.11, 0)],
]
for (const x of [-0.92, 0.95])
  for (const z of [-0.62, 0.62])
    car.push(['Wheel', new CylinderGeometry(0.28, 0.28, 0.2, 18).rotateX(Math.PI / 2).translate(x, -0.28, z)])
let count = 0
const lines = ['# Original geometric concept vehicle']
for (const [name, mesh] of car) {
  lines.push('o ' + name)
  const a = mesh.attributes.position
  for (let i = 0; i < a.count; i++)
    lines.push(
      `v ${a.getX(i)} ${a.getY(i)} ${a.getZ(i)} ${name === 'Wheel' ? '0.23 0.25 0.30' : '0.94 0.42 0.27'}`,
    )
  const index = mesh.index.array
  for (let j = 0; j < index.length; j += 3)
    lines.push(`f ${index[j] + count + 1} ${index[j + 1] + count + 1} ${index[j + 2] + count + 1}`)
  count += a.count
  mesh.dispose()
}
await writeFile('public/models/vehicle.obj', lines.join('\n') + '\n')
const points = []
function ellipsoid(cx, cy, cz, rx, ry, rz, count, shade) {
  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * (i + 0.5)) / count,
      rad = Math.sqrt(1 - y * y),
      a = i * 2.3999632297
    points.push(
      `${(cx + rx * rad * Math.cos(a)).toFixed(5)} ${(cy + ry * y).toFixed(5)} ${(cz + rz * rad * Math.sin(a)).toFixed(5)} ${shade}`,
    )
  }
}
ellipsoid(0, 0.62, 0, 0.51, 0.75, 0.47, 2000, '238 177 135')
ellipsoid(0, -0.39, 0, 0.28, 0.58, 0.31, 900, '218 151 119')
ellipsoid(0, -1.02, -0.1, 1.08, 0.4, 0.57, 1600, '156 111 131')
ellipsoid(0, 0.5, 0.48, 0.113, 0.2, 0.17, 280, '247 191 141')
for (const x of [-0.51, 0.51]) ellipsoid(x, 0.58, 0, 0.16, 0.22, 0.12, 220, '230 155 130')
await writeFile(
  'public/models/bust.ply',
  `ply\nformat ascii 1.0\ncomment Original DOTIFY geometric bust\nelement vertex ${points.length}\nproperty float x\nproperty float y\nproperty float z\nproperty uchar red\nproperty uchar green\nproperty uchar blue\nend_header\n${points.join('\n')}\n`,
)
const stl = ['solid DOTIFY']
const a = new Vector3(),
  b = new Vector3(),
  c = new Vector3()
for (const [height, radius] of [
  [-1, 0.72],
  [0, 0.53],
  [0.8, 0.36],
]) {
  const g = new IcosahedronGeometry(radius, 0).rotateY(height).translate(0, height, 0)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i)
    b.fromBufferAttribute(pos, i + 1)
    c.fromBufferAttribute(pos, i + 2)
    const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize()
    stl.push(
      'facet normal ' + normal.toArray().join(' '),
      'outer loop',
      ...[a, b, c].map((v) => 'vertex ' + v.toArray().join(' ')),
      'endloop',
      'endfacet',
    )
  }
  g.dispose()
}
stl.push('endsolid DOTIFY')
await writeFile('public/models/totem.stl', stl.join('\n') + '\n')
