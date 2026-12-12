import { it, expect } from 'vitest'
import { recipe, evaluate } from '../src/motion/model'
import { points } from '../src/motion/match'
import { particleFrame } from '../src/motion/frame'
import { defaults, type Scene } from '../src/export/scene'
import { parseProject, serialize } from '../src/export/project'
import { cloud, svg } from '../src/export/files'
import { sample } from '../src/export/render'
import { importModel } from '../src/three/modelImport'
import { generate } from '../src/export/developer'

const a = points(3),
  b = points(3)
a.sizes.fill(0.01)
a.colors.fill(0.6)
b.sizes.fill(1)
a.positions.set([0, 0, 0, 0.3, 0, 0, 0, 0.2, 0.1])
b.positions.set([1, 0, 0, 0, 0.4, 0, 0.2, 0.1, 0])
const scene: Scene = {
  version: 1,
  kind: 'Planar',
  shape: 'Circle',
  background: '#112233',
  aspect: 1,
  time: 0,
  a,
}
const motion: Scene = { ...scene, kind: 'Motion', project: { ...recipe(6), count: 3 }, b }
it('round trips both morph endpoints and the timeline', () => {
  const parsed = parseProject(serialize(motion))
  expect(parsed).toEqual(motion)
  for (const time of [0, 2.75, 6, 2.75]) {
    const expected = points(3)
    particleFrame(motion.project!, evaluate(motion.project!, time), a, b, expected, 3)
    const mark = sample(parsed, defaults, time).at(1)
    expect([mark.x, mark.y, mark.z]).toEqual(Array.from(expected.positions.slice(3, 6)))
  }
})
it('rejects unsupported versions, invalid buffers, prototype keys and broken timeline ranges', () => {
  for (const value of [
    { ...scene, version: 9 },
    { ...scene, aspect: 0 },
    { ...scene, alpha: new Float32Array(4) },
    { ...scene, a: { ...a, sizes: new Float32Array([1, NaN, 1]) } },
    { ...motion, project: { ...motion.project, stagger: 1 } },
    { ...scene, metadata: { constructor: 'x' } },
  ])
    expect(() => parseProject(serialize(value as Scene))).toThrow()
})
it.each(['Circle', 'Square', 'Cross', 'Diamond', 'Ring'])(
  'writes three editable %s paths in projected units',
  (shape) => {
    const xml = svg(scene, { ...defaults, mode: 'Transparent', shape })
    expect(xml.match(/<path /g)).toHaveLength(3)
    expect(xml).toContain('viewBox="0 0 1080 1080"')
    expect(xml).toContain('#999999')
    expect(xml).not.toMatch(/<rect|script|<image/)
    expect(sample(scene, defaults, 0).at(0).u).toBe(540)
  },
)
it.each(['PLY', 'GLB'])('reopens exported %s as points in Studio', async (format) => {
  const result = cloud(scene, defaults, format)
  const bytes = typeof result === 'string' ? new TextEncoder().encode(result) : result
  const model = await importModel(Uint8Array.from(bytes).buffer, 'test.' + format.toLowerCase())
  expect(model.parts[0]!.positions).toHaveLength(9)
  expect(model.parts[0]!.triangles).toHaveLength(0)
})
it('preserves ids, color, units and orientation in tabular formats', () => {
  const o = { ...defaults, units: 2, axis: 'Z up' }
  expect(JSON.parse(String(cloud(scene, o, 'JSON')))[2]).toMatchObject({
    id: 2,
    xyz: [0, -0.2, 0.4],
    rgba: [153, 153, 153, 255],
  })
  expect(String(cloud(scene, o, 'CSV'))).toContain('0,-0.2,0.4,153')
  expect(String(cloud(scene, o, 'XYZ'))).toContain('0 -0.2 0.4 153')
})
it.each(['JavaScript', 'HTML', 'React JS', 'React TS', 'Three.js', 'GSAP'])(
  'packages actual sources and safe markup for %s',
  (f) => {
    const pkg = generate({ ...motion, metadata: '</script><script>alert(1)' }, defaults, f)
    expect(pkg.html).not.toContain('</script><script>alert')
    expect(pkg.html).toContain('float32')
    if (f !== 'HTML') expect(pkg.files['src/particles.js']).toContain('dispose')
    expect(() => generate(scene, { ...defaults, selector: '"><script>' }, f)).toThrow()
  },
)
