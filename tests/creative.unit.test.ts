import { expect, test } from 'vitest'
import { convert, defaults } from '../src/engines/image'
import { defaultText, shapes, textDirection, validateText } from '../src/engines/studioSources'
import { creativePresets } from '../src/presets/creative'

test('validates Unicode character and line bounds and detects base direction', () => {
  expect(() => validateText('Édition\nFrançais · 42\nتصميم DOTIFY')).not.toThrow()
  expect(() => validateText('')).not.toThrow()
  expect(() => validateText('😀'.repeat(360))).not.toThrow()
  expect(() => validateText('😀'.repeat(361))).toThrow(/360/)
  expect(() => validateText('x\r\n'.repeat(8))).toThrow(/8 lines/)
  expect(textDirection('2026 · تصميم DOTIFY', 'auto')).toBe('rtl')
  expect(textDirection('42 · DOTIFY تصميم', 'auto')).toBe('ltr')
  expect(textDirection(defaultText.text, 'rtl')).toBe('rtl')
})

test('preset identifiers are unique and reference supported shapes and directions', () => {
  expect(new Set(creativePresets.map((preset) => preset.id)).size).toBe(16)
  const available = Object.values(shapes).flat()
  expect(new Set(available).size).toBe(28)
  for (const preset of creativePresets) {
    if (preset.source.kind === 'shape') expect(available).toContain(preset.source.shape)
    else {
      const text = preset.source.text
      expect(() => validateText(text)).not.toThrow()
    }
  }
})

test('logo marks preserve input color, stay bounded, and reproduce deterministically', () => {
  const data = new Uint8ClampedArray(32 * 32 * 4)
  for (let y = 8; y < 24; y++) for (let x = 8; x < 24; x++) data.set([30, 140, 250, 255], (y * 32 + x) * 4)
  const input = { width: 32, height: 32, data }
  const settings = { ...defaults, logo: 'Original color' as const, randomness: 15, seed: 44 }
  const first = convert(input, settings, true, undefined, true)
  const repeat = convert(input, settings, true, undefined, true)
  expect(first.count).toBeGreaterThan(0)
  expect(first.marks?.length).toBe(first.count * 5)
  expect(first.marks?.[3]).toBe(0x1e8cfa)
  expect(first.marks).toEqual(repeat.marks)
  const outline = convert(input, { ...settings, logo: 'Outline' }, true, undefined, true)
  expect(outline.count).toBeGreaterThan(0)
  expect(outline.count).toBeLessThan(first.count)
})
