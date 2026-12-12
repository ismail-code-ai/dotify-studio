import { expect, test, vi } from 'vitest'
import { freshPreparation, prepare, suggest } from '../src/engines/preparation'
import { convert, defaults } from '../src/engines/image'

class TestImageData {
  data: Uint8ClampedArray<ArrayBuffer>
  constructor(
    public width: number,
    public height: number,
  ) {
    this.data = new Uint8ClampedArray(width * height * 4)
  }
}
const sample = () => {
  const image = new TestImageData(4, 2)
  for (let i = 0; i < 8; i++) image.data.set([20 + i * 20, 10, 8, 255], i * 4)
  return image as ImageData
}

test('rotation, crop and masking preserve the source buffer', () => {
  vi.stubGlobal('ImageData', TestImageData)
  try {
    const original = sample()
    const before = original.data.slice()
    const turned = prepare(original, { ...freshPreparation, rotation: 1 })
    expect([turned.width, turned.height, turned.data[0]]).toEqual([2, 4, 100])
    const cropped = prepare(original, {
      ...freshPreparation,
      ratio: 1,
      x: 0,
      mask: [{ x: 0, y: 0, radius: 0.4 }],
    })
    expect([cropped.width, cropped.height, cropped.data[3], cropped.data[7]]).toEqual([2, 2, 0, 255])
    expect(original.data).toEqual(before)
  } finally {
    vi.unstubAllGlobals()
  }
})

test('RGB renders a graded opaque colored shadow at high contrast', () => {
  const input = { width: 64, height: 64, data: new Uint8ClampedArray(64 * 64 * 4) }
  for (let i = 0; i < input.data.length; i += 4) input.data.set([38, 19, 8, 255], i)
  const converted = convert(input, { ...defaults, mode: 'RGB Particles', contrast: 106, gamma: 2.15 })
  const rgba = converted.data.findIndex((value, index) => index % 4 === 3 && value === 255)
  expect(rgba).toBeGreaterThan(3)
  const [r, g, b] = converted.data.slice(rgba - 3, rgba)
  expect(r!).toBeGreaterThan(g!)
  expect(g!).toBeGreaterThan(b!)
  expect(r!).toBeGreaterThan(45)
})

test('auto enhance is deterministic and suggests a lift for low-key imagery', () => {
  const input = sample()
  expect(suggest(input)).toEqual(suggest(input))
  expect(suggest(input).brightness).toBeGreaterThan(0)
})
