import { it, expect } from 'vitest'
import { surface, field, forms, backgrounds } from '../src/art/surfaces'
import { dictionary } from '../src/phrases'
it('samples distinct finite deterministic studies and fields', () => {
  for (const [names, fn] of [
    [forms, surface],
    [backgrounds, field],
  ] as const) {
    const signals = names.map((_, i) =>
      Array.from({ length: 30 }, (_, j) => fn(i, j / 30, j / 33, j, 0.2, 0.5)).flat(),
    )
    expect(signals.flat().every(Number.isFinite)).toBe(true)
    expect(new Set(signals.map((s) => s.join())).size).toBe(names.length)
  }
  expect(forms).toHaveLength(24)
  expect(backgrounds).toHaveLength(12)
})
it('translates numbered labels while retaining numbers and code identifiers', () => {
  expect(dictionary('ar')('01 Format')).toBe('01 الصيغة')
  expect(dictionary('fr')('Open Studio ↗')).toBe('Ouvrir le studio ↗')
  expect(dictionary('ar')('WebGL 2')).toBe('WebGL 2')
})
it('translates import and encoding failures in both additional languages', () => {
  const fr = dictionary('fr')
  const ar = dictionary('ar')
  for (const failure of [
    'Choose a nonempty image up to 20 MB.',
    'External glTF resources are blocked. Use GLB or embedded data buffers.',
    'Unsupported PLY property.',
    'Invalid ASCII STL facets.',
    'Encoder returned an incomplete stream.',
    'Project exceeds 48 MiB.',
    'Unsupported .dotify version. Use schema 1.',
  ]) {
    expect(ar(failure)).toMatch(/[\u0600-\u06ff]/)
    expect(fr(failure)).not.toBe(failure)
  }
})
