import { seededRandom } from './procedural'

export const modes = [
  'Classic Halftone',
  'Ordered Dithering',
  'Floyd–Steinberg Dithering',
  'Stippling',
  'Pixel Dots',
  'Edge Particles',
  'RGB Particles',
] as const
export type Settings = {
  mode: (typeof modes)[number]
  shape: 'Circle' | 'Square' | 'Cross'
  size: number
  density: number
  spacing: number
  brightness: number
  contrast: number
  gamma: number
  threshold: number
  opacity: number
  randomness: number
  seed: number
  foreground: string
  background: string
  original: boolean
  transparent: boolean
  invert: boolean
  logo?: 'Silhouette' | 'Outline' | 'Filled' | 'Original color'
  edgePreservation?: number
  sizing?: 'Uniform' | 'Luminance' | 'Detail-aware'
  quality?: 'Auto' | 'Draft' | 'Fine'
}
export const defaults: Settings = {
  mode: modes[0],
  shape: 'Circle',
  size: 105,
  density: 100,
  spacing: 5,
  brightness: 0,
  contrast: 10,
  gamma: 1,
  threshold: 0,
  opacity: 100,
  randomness: 0,
  seed: 91,
  foreground: '#f5f5f5',
  background: '#0b0b0b',
  original: false,
  transparent: false,
  invert: false,
}
export const looks: Record<string, Partial<Settings>> = {
  'Monochrome Portrait': { contrast: 22, gamma: 1.12, spacing: 4 },
  'Prestige-inspired Dots': { mode: modes[1], spacing: 5, size: 91, contrast: 18 },
  'Orange Accent': { foreground: '#ff641e', contrast: 25, randomness: 12 },
  'Retro Dither': { mode: modes[2], shape: 'Square', size: 86, spacing: 7 },
  'High Contrast': { contrast: 90, threshold: 24 },
  'Fine Stippling': { mode: modes[3], spacing: 3, randomness: 78, size: 79 },
  'Pixel Grid': { mode: modes[4], spacing: 9, shape: 'Square', size: 84, original: true },
  'Soft Halftone': { contrast: -15, gamma: 1.2, spacing: 6 },
  'Detailed Portrait': { spacing: 3, sizing: 'Detail-aware', gamma: 1.1 },
  'Cinematic Contrast': { contrast: 45, foreground: '#ffd2a0', background: '#191213' },
  'Fine Color Dots': { mode: modes[6], spacing: 3, size: 95, sizing: 'Detail-aware' },
  'Minimal Silhouette': { mode: modes[4], threshold: 52, spacing: 8 },
  'Edge Illustration': { mode: modes[5], gamma: 1.2, spacing: 4, foreground: '#ffae83' },
  'Color Particles': { mode: modes[6], size: 93, spacing: 6 },
}

const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
const clamp = (n: number) => Math.max(0, Math.min(1, n))

export function convert(
  input: Pick<ImageData, 'width' | 'height' | 'data'>,
  s: Settings,
  compact = false,
  progress = (percent: number) => {
    void percent
  },
  collectMarks = false,
) {
  const limit =
    s.quality === 'Draft' ? 720 : s.quality === 'Fine' ? (compact ? 1440 : 2160) : compact ? 1200 : 1800
  const scale = Math.min(limit / Math.max(input.width, input.height), 8)
  const width = Math.max(1, Math.round(input.width * scale))
  const height = Math.max(1, Math.round(input.height * scale))
  const pitch = Math.max(
    1,
    (s.spacing * limit) / 1200,
    Math.sqrt((width * height) / (compact ? 72000 : 160000)),
  )
  const cols = Math.ceil(width / pitch)
  const rows = Math.ceil(height / pitch)
  const tones = new Float32Array(cols * rows)
  const colors = new Uint8ClampedArray(tones.length * 4)
  const data = new Uint8ClampedArray(width * height * 4)
  // Each mark contains x, y, radius, packed RGB and opacity in preview coordinates.
  const marks = collectMarks ? new Float32Array(cols * rows * 5) : undefined
  const random = seededRandom(s.seed)
  const rgbMode = s.mode === 'RGB Particles'
  const curve = 2 ** (s.contrast / 155)
  // Average the source footprint with premultiplied alpha to avoid dark fringes.
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x
      const left = Math.floor((x * input.width) / cols)
      const top = Math.floor((y * input.height) / rows)
      const right = Math.max(left + 1, Math.floor(((x + 1) * input.width) / cols))
      const bottom = Math.max(top + 1, Math.floor(((y + 1) * input.height) / rows))
      let r = 0,
        g = 0,
        b = 0,
        a = 0
      for (let v = top; v < bottom; v++)
        for (let u = left; u < right; u++) {
          const p = (v * input.width + u) * 4
          const alpha = input.data[p + 3]!
          a += alpha
          r += input.data[p]! * alpha
          g += input.data[p + 1]! * alpha
          b += input.data[p + 2]! * alpha
        }
      if (!a) continue
      colors[i * 4] = r / a
      colors[i * 4 + 1] = g / a
      colors[i * 4 + 2] = b / a
      colors[i * 4 + 3] = a / ((right - left) * (bottom - top))
      const luma = (0.2126 * r + 0.7152 * g + 0.0722 * b) / (a * 255)
      let contrasted = clamp((luma - 0.5) * (1 + s.contrast / 50) + 0.5 + s.brightness / 100)
      if (rgbMode) {
        // A smooth contrast curve retains gradation in shadows and highlights.
        const shifted = clamp(luma + s.brightness / 100)
        const lifted = shifted ** curve
        contrasted = lifted / (lifted + (1 - shifted) ** curve)
      }
      const adjusted = contrasted ** (1 / s.gamma)
      tones[i] = s.invert ? 1 - adjusted : adjusted
    }
  }
  progress(30)
  const ink = parseInt(s.foreground.slice(1), 16)
  const originalColor = s.logo ? s.logo === 'Original color' : s.original
  const baseRadius = (pitch * s.size) / 200
  const edgeWeight = s.logo ? (s.edgePreservation ?? 65) / 100 : 0
  const circle = s.shape === 'Circle',
    cross = s.shape === 'Cross'
  let count = 0
  function mark(cx: number, cy: number, radius: number, color: number, alpha: number) {
    if (radius <= 0 || !alpha) return
    if (marks) {
      const i = count * 5
      marks[i] = cx
      marks[i + 1] = cy
      marks[i + 2] = radius
      marks[i + 3] = color
      marks[i + 4] = alpha
    }
    count++
    const red = color >> 16,
      green = (color >> 8) & 255,
      blue = color & 255
    const left = Math.max(0, Math.floor(cx - radius)),
      right = Math.min(width, cx + radius)
    const bottom = Math.min(height, cy + radius)
    for (let y = Math.max(0, Math.floor(cy - radius)); y < bottom; y++) {
      const dy = Math.abs(y + 0.5 - cy),
        dy2 = dy * dy
      for (let x = left; x < right; x++) {
        const dx = Math.abs(x + 0.5 - cx)
        let distance = circle ? Math.sqrt(dx * dx + dy2) : Math.max(dx, dy)
        if (cross) distance = Math.max(distance, Math.min(dx, dy) + radius * 0.68)
        const coverage = clamp(radius + 0.5 - distance) * alpha
        const offset = (y * width + x) * 4
        if (coverage * 255 > data[offset + 3]!) {
          data[offset] = red
          data[offset + 1] = green
          data[offset + 2] = blue
          data[offset + 3] = coverage * 255
        }
      }
    }
  }
  function diffuse(index: number, error: number) {
    if (colors[index * 4 + 3]) tones[index] = tones[index]! + error / 16
  }
  const edge = (i: number) => ((s.logo ? 1 : tones[i]!) * colors[i * 4 + 3]!) / 255
  for (let y = 0; y < rows; y++) {
    if (y % 32 === 0) progress(30 + Math.floor((69 * y) / rows))
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x
      const alpha = ((colors[i * 4 + 3]! / 255) * s.opacity) / 100
      if (!alpha) continue
      let tone = tones[i]!
      let detail = 0
      if (s.mode === 'Edge Particles' || s.sizing === 'Detail-aware' || s.logo) {
        const gx = edge(x + 1 < cols ? i + 1 : i) - edge(x ? i - 1 : i)
        const gy = edge(y + 1 < rows ? i + cols : i) - edge(y ? i - cols : i)
        detail = clamp(Math.hypot(gx, gy) * 2)
        if (s.mode === 'Edge Particles') tone = detail
      }
      if (s.logo === 'Outline') tone = detail
      else if (s.logo === 'Silhouette' || s.logo === 'Original color') tone = 1
      else if (s.logo === 'Filled') tone = 0.32 + 0.68 * tone
      if (s.logo && s.logo !== 'Outline') tone = Math.max(tone, (detail * (s.edgePreservation ?? 65)) / 100)
      if (s.threshold > 0 && tone < s.threshold / 100) tone = 0
      let strength = Math.sqrt(clamp(tone))
      if (s.mode === 'Ordered Dithering') strength = Number(tone > (bayer[(y % 4) * 4 + (x % 4)]! + 0.5) / 16)
      if (s.mode === 'Floyd–Steinberg Dithering') {
        strength = Number(tone >= 0.5)
        const error = tone - strength
        if (x + 1 < cols) diffuse(i + 1, error * 7)
        if (x) diffuse(i + cols - 1, error * 3)
        diffuse(i + cols, error * 5)
        if (x + 1 < cols) diffuse(i + cols + 1, error)
      }
      if (s.mode === 'Stippling') strength = Number(random() < tone)
      if (random() * 100 >= s.density || !strength) continue
      const jitter = s.randomness / 100 + (s.mode === 'Stippling' ? 0.54 : 0)
      const cx = ((x + 0.5) * width) / cols + (random() - 0.5) * pitch * jitter
      const cy = ((y + 0.5) * height) / rows + (random() - 0.5) * pitch * jitter
      const radius = edgeWeight ? baseRadius * (1 + detail * edgeWeight * 0.35) : baseRadius
      const color = originalColor
        ? (colors[i * 4]! << 16) | (colors[i * 4 + 1]! << 8) | colors[i * 4 + 2]!
        : ink
      if (rgbMode && !s.logo) {
        // Tone-map luma once and retain chroma by scaling the sampled RGB together.
        const index = i * 4
        const r = s.invert ? 255 - colors[index]! : colors[index]!
        const g = s.invert ? 255 - colors[index + 1]! : colors[index + 1]!
        const b = s.invert ? 255 - colors[index + 2]! : colors[index + 2]!
        const luma = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
        const target = Math.pow(clamp(tone), 0.65)
        const factor = target / Math.max(luma, 0.04)
        const channel = (value: number) =>
          Math.round(
            255 * clamp(luma < 0.04 ? target + (value / 255 - luma) * factor : (value / 255) * factor),
          )
        const rgb = s.original ? color : (channel(r) << 16) | (channel(g) << 8) | channel(b)
        const variation =
          s.sizing === 'Uniform'
            ? 1
            : s.sizing === 'Detail-aware'
              ? 0.82 + 0.18 * strength - 0.34 * detail
              : 0.67 + 0.33 * strength
        mark(cx, cy, radius * variation, rgb, alpha)
      } else {
        const toneSize =
          s.sizing === 'Uniform'
            ? 1
            : s.sizing === 'Detail-aware'
              ? Math.max(0.22, strength * (1 - 0.42 * detail))
              : strength
        if (s.mode === 'Pixel Dots') mark(cx, cy, radius * (s.sizing ? toneSize : 1), color, alpha * tone)
        else mark(cx, cy, radius * toneSize, color, alpha)
      }
    }
  }
  return { width, height, data, count, marks: marks?.subarray(0, count * 5) }
}
