import { expect, test } from 'vitest'
import { advance, curves, ease, effects, evaluate, keyed, recipe, recipes, track } from '../src/motion/model'
import { particleFrame } from '../src/motion/frame'
import { match, points } from '../src/motion/match'
const a = points(8),
  b = points(8)
a.positions.set(Array.from({ length: 24 }, (_, i) => Math.sin(i) * 0.24))
a.sizes.fill(0.8)
b.sizes.fill(1)
b.positions.fill(1)
const sample = (
  p: ReturnType<typeof recipe>,
  t: number,
  pointer?: { x: number; y: number; weight: number },
) => {
  const out = points(8)
  particleFrame(p, evaluate(p, t), a, b, out, 8, pointer)
  return out
}
test.each(effects)('%s changes the frame and is seekable', (effect) => {
  const p = recipe(0)
  p.tracks = [track(effect)]
  const direct = sample(p, 2.4)
  expect(sample(p, 3.7)).not.toEqual(direct)
  sample(p, 0)
  sample(p, 1)
  expect(sample(p, 2.4)).toEqual(direct)
  sample(p, 6)
  sample(p, 4)
  expect(sample(p, 2.4)).toEqual(direct)
})
test.each(curves)('%s has finite interpolation and exact endpoints', (name) => {
  const b = recipe(0).bezier
  expect(ease(name, 0, b)).toBe(0)
  expect(ease(name, 1, b)).toBe(1)
  for (let i = 1; i < 100; i++) expect(Number.isFinite(ease(name, i / 100, b))).toBe(true)
})
test('different counts match without mutation and hit both endpoints', () => {
  const original = structuredClone(a)
  for (const method of ['Random', 'Spatial', 'Index']) {
    expect(match(a, 32, method, 5)).toEqual(match(a, 32, method, 5))
    expect(match(a, 4, method, 5).sizes.length).toBe(4)
  }
  expect(sample(recipe(6), 0).positions).toEqual(a.positions)
  expect(sample(recipe(6), 6).positions).toEqual(b.positions)
  expect(a).toEqual(original)
})
test('clock boundaries, region, and reverse', () => {
  const p = recipe(0)
  expect(advance(p, 5.9, 0.2, 1).flip).toBe(true)
  p.loop = 'Once'
  expect(advance(p, 0, -0.1, 1).done).toBe(true)
  p.loop = 'Repeat'
  expect(advance(p, 6, 0.1, 2).remaining).toBe(1)
  p.loop = 'Infinite'
  expect(advance(p, 0, -0.1, 1).next).toBeCloseTo(5.9)
  p.loop = 'Region'
  p.from = 1
  p.to = 2
  expect(advance(p, 2, 0.1, 1).next).toBeCloseTo(1.1)
})
test('short rotation path, camera interpolation and overlapping keys', () => {
  const p = recipe(5)
  expect(evaluate(p, 3).values.Orbit).toBe(-5)
  const keys = [
    { at: 0, value: 350, ease: 'Linear' },
    { at: 6, value: 10, ease: 'Linear' },
  ]
  expect(keyed(keys, 3, 'Rotation X', p.bezier)).toBe(360)
  p.tracks.push({ ...track('Transform'), keys: { Orbit: keys } })
  expect(evaluate(p, 3).values.Orbit).toBe(180)
})
test('opposing fields displace particles in opposite directions', () => {
  const p = recipe(0)
  p.tracks = []
  const pointer = { x: 0.1, y: 0.2, weight: 1 }
  p.pointer.mode = 'Attract'
  expect(sample(p, 1, pointer).positions[0]).toBeGreaterThan(0)
  p.pointer.mode = 'Repel'
  expect(sample(p, 1, pointer).positions[0]).toBeLessThan(0)
})
test.each(recipes)('%s round trips', (name) => {
  const p = recipe(recipes.indexOf(name))
  expect(evaluate(JSON.parse(JSON.stringify(p)), 2)).toEqual(evaluate(p, 2))
})
