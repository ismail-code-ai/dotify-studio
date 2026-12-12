import { it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { checkSize, rasterHeader } from '../src/engines/importImage'
import { convert, defaults, modes } from '../src/engines/image'

const data = new Uint8ClampedArray(32 * 32 * 4)
const input = { width: 32, height: 32, data }
it('reads real PNG dimensions and rejects invalid headers and sizes', () => {
  expect(rasterHeader(readFileSync('public/astronaut.png'))).toEqual({
    type: 'image/png',
    width: 512,
    height: 512,
  })
  expect(rasterHeader(new Uint8Array(80))).toBeNull()
  for (const size of [0, -1, 12001, 6000]) expect(() => checkSize(size, size)).toThrow()
})
it('preserves transparency across every mode', () => {
  data.fill(0)
  for (const mode of modes) expect(convert(input, { ...defaults, mode, invert: true }).count).toBe(0)
})
it('preserves sampled color and alpha', () => {
  for (let i = 0; i < data.length; i += 4) data.set([245, 135, 33, 119], i)
  const result = convert(input, { ...defaults, original: true })
  const offset = result.data.findIndex((v, i) => i % 4 === 3 && v === 119)
  expect(Array.from(result.data.slice(offset - 3, offset + 1))).toEqual([245, 135, 33, 119])
})
it('halftone grows dots with light and both dither methods distribute half tones', () => {
  function tone(value: number) {
    for (let i = 0; i < data.length; i += 4) data.set([value, value, value, 255], i)
    return convert(input, defaults)
  }
  const white = tone(255)
  const gray = tone(128)
  expect(gray.data.filter(Boolean).length).toBeLessThan(white.data.filter(Boolean).length)
  const ordered = convert(input, { ...defaults, mode: modes[1] })
  const diffusion = convert(input, { ...defaults, mode: modes[2] })
  for (const result of [ordered, diffusion]) expect(result.count / white.count).toBeCloseTo(0.5, 1)
  tone(90)
  const first = convert(input, { ...defaults, mode: modes[1] })
  const second = convert(input, { ...defaults, mode: modes[2] })
  expect(Buffer.from(first.data).equals(Buffer.from(second.data))).toBe(false)
  expect(tone(0).count).toBe(0)
})
it('repeats stippling with the same seed', () => {
  data.fill(175)
  const draw = (seed: number) => Buffer.from(convert(input, { ...defaults, mode: modes[3], seed }).data)
  expect(draw(7).equals(draw(7))).toBe(true)
  expect(draw(7).equals(draw(8))).toBe(false)
})
