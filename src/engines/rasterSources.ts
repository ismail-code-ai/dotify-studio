import { seededRandom } from './procedural'
import { hasArabic, loadStudioFont } from './studioFonts'
import {
  polygonSides,
  strokeShapes,
  textDirection,
  validateText,
  type GeneratedSource,
  type ShapeSource,
  type TextSource,
} from './studioSources'

const artWidth = 960
const artHeight = 720
const tau = Math.PI * 2
const radians = (degrees: number) => (degrees * Math.PI) / 180
type Point = readonly [number, number]

function drawText(ctx: CanvasRenderingContext2D, source: TextSource) {
  const lines = source.text.replace(/\r\n?/g, '\n').split('\n')
  const bounds = artWidth - source.padding * 2
  const lineStep = source.lineHeight * source.size
  const font = `${source.weight} ${source.size}px "${source.font}", "Noto Sans Arabic", sans-serif`
  ctx.font = font
  ctx.textBaseline = 'alphabetic'
  ctx.lineJoin = 'round'
  ctx.lineWidth = source.stroke
  const metrics = lines.map((line) => {
    ctx.direction = textDirection(line, source.direction)
    if ('letterSpacing' in ctx) ctx.letterSpacing = (hasArabic(line) ? 0 : source.spacing) + 'px'
    return ctx.measureText(line)
  })
  const widths = metrics.map((item) =>
    Math.max(item.width, item.actualBoundingBoxLeft + item.actualBoundingBoxRight),
  )
  const ascent = Math.max(source.size * 0.64, ...metrics.map((item) => item.actualBoundingBoxAscent))
  const descent = Math.max(source.size * 0.17, ...metrics.map((item) => item.actualBoundingBoxDescent))
  const contentHeight = ascent + descent + (lines.length - 1) * lineStep
  const width = Math.max(1, ...widths) + (source.paint === 'outline' ? source.stroke : 0)
  const height = contentHeight + (source.paint === 'outline' ? source.stroke : 0)
  const rotation = radians(source.rotation)
  const c = Math.abs(Math.cos(rotation)),
    s = Math.abs(Math.sin(rotation))
  const scale = Math.min(
    1,
    bounds / (width * c + height * s),
    (artHeight - source.padding * 2) / (width * s + height * c),
  )
  ctx.translate(artWidth / 2 + source.x, artHeight / 2 + source.y)
  ctx.rotate(rotation)
  ctx.scale(scale, scale)
  lines.forEach((line, index) => {
    ctx.direction = textDirection(line, source.direction)
    const leftEdge = source.align === 'start' ? ctx.direction === 'ltr' : ctx.direction === 'rtl'
    ctx.textAlign = source.align === 'center' ? 'center' : leftEdge ? 'left' : 'right'
    if ('letterSpacing' in ctx) ctx.letterSpacing = (hasArabic(line) ? 0 : source.spacing) + 'px'
    const x = source.align === 'center' ? 0 : width * (leftEdge ? -0.5 : 0.5)
    const baseline = -contentHeight / 2 + ascent + lineStep * index
    if (source.paint === 'outline') ctx.strokeText(line, x, baseline)
    else ctx.fillText(line, x, baseline)
  })
}

function drawShape(ctx: CanvasRenderingContext2D, source: ShapeSource) {
  const {
    shape,
    width,
    height,
    scale,
    sides,
    points,
    inner,
    turns,
    frequency,
    amplitude,
    stroke,
    radius,
    paint,
  } = source
  const halfWidth = (width * scale) / 200
  const halfHeight = (height * scale) / 200
  const proportion = inner / 100
  const unit = Math.max(1, Math.min(halfWidth, halfHeight))
  const random = seededRandom(913)
  const polygon = (vertices: Point[]) => {
    vertices.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    ctx.closePath()
  }
  function trace(segments: number, point: (t: number) => Point, closed = false) {
    for (let index = 0; index <= segments; index++) {
      const [x, y] = point(index / segments)
      if (!index) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    if (closed) ctx.closePath()
  }
  function dot(x: number, y: number, r: number) {
    ctx.moveTo(x + r, y)
    ctx.arc(x, y, r, 0, tau)
  }

  ctx.translate(artWidth / 2 + source.x, artHeight / 2 + source.y)
  ctx.rotate(radians(source.rotation))
  ctx.lineWidth = stroke
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.beginPath()
  const regular = polygonSides[shape]
  if (regular || shape === 'Star') {
    const star = shape === 'Star'
    const count = star ? points * 2 : sides
    trace(
      count,
      (t) => {
        const angle = t * tau - Math.PI / 2
        const r = star && Math.round(t * count) % 2 ? proportion : 1
        return [Math.cos(angle) * halfWidth * r, Math.sin(angle) * halfHeight * r]
      },
      true,
    )
  } else
    switch (shape) {
      case 'Circle':
      case 'Sphere silhouette':
        ctx.ellipse(0, 0, halfWidth, halfHeight, 0, 0, tau)
        break
      case 'Square':
      case 'Rectangle':
        ctx.roundRect(-halfWidth, -halfHeight, 2 * halfWidth, 2 * halfHeight, Math.min(unit, radius))
        break
      case 'Diamond':
        polygon([
          [0, -halfHeight],
          [halfWidth, 0],
          [0, halfHeight],
          [-halfWidth, 0],
        ])
        break
      case 'Ring':
        ctx.ellipse(0, 0, halfWidth, halfHeight, 0, 0, tau)
        ctx.moveTo(halfWidth * proportion, 0)
        ctx.ellipse(0, 0, halfWidth * proportion, halfHeight * proportion, 0, 0, tau)
        break
      case 'Heart':
        trace(
          180,
          (t) => {
            const a = t * tau
            return [
              halfWidth * Math.sin(a) ** 3,
              (-halfHeight *
                (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a) + 2)) /
                17,
            ]
          },
          true,
        )
        break
      case 'Crescent moon': {
        // Intersect the two circles and traverse the outer and inner arcs as one path.
        const offset = 0.56
        const angle = Math.acos(offset / 2)
        const holeAngle = Math.PI - angle
        trace(100, (t) => [
          halfWidth * Math.cos(angle + (tau - 2 * angle) * t),
          halfHeight * Math.sin(angle + (tau - 2 * angle) * t),
        ])
        for (let j = 1; j <= 80; j++) {
          const a = -holeAngle - ((tau - 2 * holeAngle) * j) / 80
          ctx.lineTo(halfWidth * (offset + Math.cos(a)), halfHeight * Math.sin(a))
        }
        ctx.closePath()
        break
      }
      case 'Infinity symbol':
        trace(192, (t) => [halfWidth * Math.sin(t * tau), halfHeight * 0.55 * Math.sin(t * 2 * tau)], true)
        break
      case 'Spiral':
        trace(256, (t) => [
          halfWidth * t * Math.cos(t * tau * turns),
          halfHeight * t * Math.sin(t * tau * turns),
        ])
        break
      case 'Wave':
      case 'Wave grid': {
        const rows = shape === 'Wave' ? 1 : 7
        for (let i = 0; i < rows; i++) {
          const center = rows === 1 ? 0 : ((i / (rows - 1)) * 1.6 - 0.8) * halfHeight
          trace(180, (t) => [
            halfWidth * (2 * t - 1),
            center +
              (Math.sin(t * tau * frequency + i * 0.55) * halfHeight * amplitude) / (rows === 1 ? 100 : 380),
          ])
        }
        break
      }
      case 'Flower':
      case 'Abstract blob':
        trace(
          240,
          (t) => {
            const a = t * tau
            const r =
              shape === 'Flower'
                ? 0.58 + 0.42 * Math.cos(a * points)
                : 0.8 + 0.12 * Math.sin(a * 3 + 0.6) + 0.08 * Math.cos(a * 5)
            return [halfWidth * r * Math.cos(a), halfHeight * r * Math.sin(a)]
          },
          true,
        )
        break
      case 'Cross':
        polygon([
          [-halfWidth / 3, -halfHeight],
          [halfWidth / 3, -halfHeight],
          [halfWidth / 3, -halfHeight / 3],
          [halfWidth, -halfHeight / 3],
          [halfWidth, halfHeight / 3],
          [halfWidth / 3, halfHeight / 3],
          [halfWidth / 3, halfHeight],
          [-halfWidth / 3, halfHeight],
          [-halfWidth / 3, halfHeight / 3],
          [-halfWidth, halfHeight / 3],
          [-halfWidth, -halfHeight / 3],
          [-halfWidth / 3, -halfHeight / 3],
        ])
        break
      case 'Arrow':
        polygon([
          [-halfWidth, -halfHeight / 3],
          [0, -halfHeight / 3],
          [0, -halfHeight],
          [halfWidth, 0],
          [0, halfHeight],
          [0, halfHeight / 3],
          [-halfWidth, halfHeight / 3],
        ])
        break
      case 'Cube outline': {
        const back: Point[] = [
          [-0.4, -0.98],
          [0.95, -0.98],
          [0.95, 0.42],
          [-0.4, 0.42],
        ]
        const front: Point[] = [
          [-0.95, -0.42],
          [0.4, -0.42],
          [0.4, 0.98],
          [-0.95, 0.98],
        ]
        for (const face of [back, front]) polygon(face.map(([x, y]) => [x * halfWidth, y * halfHeight]))
        front.forEach(([x, y], i) => {
          ctx.moveTo(x * halfWidth, y * halfHeight)
          ctx.lineTo(back[i]![0] * halfWidth, back[i]![1] * halfHeight)
        })
        break
      }
      case 'Dot grid':
      case 'Checkerboard': {
        const cells = 12
        for (let y = 0; y < cells; y++)
          for (let x = 0; x < cells; x++) {
            const w = (2 * halfWidth) / cells,
              h = (2 * halfHeight) / cells
            if (shape === 'Checkerboard') {
              if ((x + y) % 2 === 0) ctx.rect(-halfWidth + x * w, -halfHeight + y * h, w, h)
            } else dot(-halfWidth + (x + 0.5) * w, -halfHeight + (y + 0.5) * h, unit / 23)
          }
        break
      }
      case 'Radial pattern':
      case 'Spiral galaxy pattern':
        for (let arm = 0; arm < 6; arm++)
          for (let index = 1; index <= 24; index++) {
            const r = index / 25
            const angle = (arm * tau) / 6 + (shape === 'Spiral galaxy pattern' ? (r * turns * tau) / 2 : 0)
            dot(halfWidth * r * Math.cos(angle), halfHeight * r * Math.sin(angle), unit * (0.025 - 0.012 * r))
          }
        break
      case 'Concentric circles':
        for (let index = 1; index <= 8; index++) {
          const r = index / 8
          ctx.moveTo(halfWidth * r, 0)
          ctx.ellipse(0, 0, halfWidth * r, halfHeight * r, 0, 0, tau)
        }
        break
      case 'Noise field':
        for (let i = 0; i < 290; i++)
          dot(
            (random() * 2 - 1) * halfWidth,
            (random() * 2 - 1) * halfHeight,
            unit * (0.009 + random() * 0.024),
          )
        break
    }
  if (paint === 'outline' || strokeShapes.includes(shape)) ctx.stroke()
  else ctx.fill('evenodd')
}

export async function rasterSource(source: GeneratedSource, compact: boolean) {
  if (source.kind === 'text') {
    validateText(source.text)
    await loadStudioFont(source.font, source.weight, source.text)
  }
  const canvas = document.createElement('canvas')
  canvas.width = compact ? 720 : artWidth
  canvas.height = compact ? 540 : artHeight
  const ctx = canvas.getContext('2d')!
  ctx.scale(canvas.width / artWidth, canvas.height / artHeight)
  ctx.fillStyle = ctx.strokeStyle = '#fff'
  if (source.kind === 'text') drawText(ctx, source)
  else drawShape(ctx, source)
  return ctx.getImageData(0, 0, canvas.width, canvas.height)
}
