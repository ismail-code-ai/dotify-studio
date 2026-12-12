import type { Settings } from './image'

export type MaskPoint = { x: number; y: number; radius: number }
export type Preparation = {
  rotation: number
  flipX: boolean
  flipY: boolean
  ratio: number
  trim: number
  x: number
  y: number
  mask: MaskPoint[]
}

export const freshPreparation: Preparation = {
  rotation: 0,
  flipX: false,
  flipY: false,
  ratio: 0,
  trim: 0,
  x: 50,
  y: 50,
  mask: [],
}

export function cropFrame(input: Pick<ImageData, 'width' | 'height'>, options: Preparation) {
  const { rotation, flipX, flipY, ratio, trim } = options
  const turned = rotation % 2 !== 0
  const frameWidth = turned ? input.height : input.width
  const frameHeight = turned ? input.width : input.height
  const width = Math.max(
    1,
    Math.round((ratio ? Math.min(frameWidth, frameHeight * ratio) : frameWidth) * (1 - trim / 100)),
  )
  const height = Math.max(
    1,
    Math.round((ratio ? Math.min(frameHeight, frameWidth / ratio) : frameHeight) * (1 - trim / 100)),
  )
  const left = Math.round(((frameWidth - width) * options.x) / 100)
  const top = Math.round(((frameHeight - height) * options.y) / 100)
  return {
    width,
    height,
    originalPoint(x: number, y: number) {
      const u = flipX ? frameWidth - 1 - (x + left) : x + left
      const v = flipY ? frameHeight - 1 - (y + top) : y + top
      switch (rotation) {
        case 1:
          return [v, input.height - 1 - u] as const
        case 2:
          return [input.width - 1 - u, input.height - 1 - v] as const
        case 3:
          return [input.width - 1 - v, u] as const
        default:
          return [u, v] as const
      }
    },
  }
}

export function prepare(input: ImageData, options: Preparation) {
  const { rotation, flipX, flipY, ratio, trim, mask } = options
  if (!rotation && !flipX && !flipY && !ratio && !trim && !mask.length) return input
  const { width, height, originalPoint } = cropFrame(input, options)
  const result = new ImageData(width, height)
  const masked = new Uint8Array(input.width * input.height)
  for (const point of mask) {
    const centerX = point.x * input.width
    const centerY = point.y * input.height
    const radius = point.radius * Math.min(input.width, input.height)
    for (
      let y = Math.max(0, Math.floor(centerY - radius));
      y < Math.min(input.height, centerY + radius);
      y++
    ) {
      for (
        let x = Math.max(0, Math.floor(centerX - radius));
        x < Math.min(input.width, centerX + radius);
        x++
      ) {
        if ((x - centerX) ** 2 + (y - centerY) ** 2 <= radius ** 2) masked[y * input.width + x] = 1
      }
    }
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [sx, sy] = originalPoint(x, y)
      const source = sy * input.width + sx
      if (masked[source]) continue
      const dest = (y * width + x) * 4
      for (let channel = 0; channel < 4; channel++)
        result.data[dest + channel] = input.data[source * 4 + channel]!
    }
  }
  return result
}

export function suggest(image: ImageData): Partial<Settings> {
  const bins = new Uint32Array(256)
  let count = 0
  for (let i = 0; i < image.data.length; i += 16) {
    if (image.data[i + 3]! < 32) continue
    const luma = Math.round(
      image.data[i]! * 0.2126 + image.data[i + 1]! * 0.7152 + image.data[i + 2]! * 0.0722,
    )
    bins[luma] = bins[luma]! + 1
    count++
  }
  if (!count) return {}
  function percentile(target: number) {
    let sum = 0
    return bins.findIndex((value) => (sum += value) >= count * target) / 255
  }
  const median = percentile(0.5)
  const spread = percentile(0.94) - percentile(0.06)
  return {
    brightness: Math.round(Math.max(-16, Math.min(26, (0.48 - median) * 55))),
    contrast: Math.round(Math.max(-12, Math.min(32, (0.78 - spread) * 55))),
    gamma: median < 0.36 ? 1.2 : 1.05,
    spacing: spread < 0.38 ? 4 : 5,
    size: 108,
    sizing: 'Detail-aware',
  }
}
