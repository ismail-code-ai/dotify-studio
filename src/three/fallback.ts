import * as T from 'three'
import type { Camera } from './camera'
import type { Appearance, Cloud, Model } from './types'

export function paintFallback(
  ctx: CanvasRenderingContext2D,
  camera: Camera,
  cloud: Cloud | undefined,
  model: Model | undefined,
  style: Appearance,
  matrix: T.Matrix4,
  x: number,
  width: number,
  height: number,
  original: boolean,
  grid: boolean,
) {
  const point = new T.Vector3(),
    end = new T.Vector3(),
    first = new T.Color(style.first),
    second = new T.Color(style.second)
  const color = new T.Color()
  function screen(p: T.Vector3, positions: Float32Array, i: number) {
    p.fromArray(positions, i).applyMatrix4(matrix).project(camera)
    p.x = x + ((p.x + 1) * width) / 2
    p.y = ((1 - p.y) * height) / 2
    return p
  }
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, 0, width, height)
  ctx.clip()
  if (grid) {
    ctx.strokeStyle = '#928aa33b'
    ctx.beginPath()
    for (let i = -5; i <= 5; i++) {
      const line = new Float32Array([
        i * 0.35,
        -1.35,
        -1.8,
        i * 0.35,
        -1.35,
        1.8,
        -1.8,
        -1.35,
        i * 0.35,
        1.8,
        -1.35,
        i * 0.35,
      ])
      screen(point, line, 0)
      screen(end, line, 3)
      ctx.moveTo(point.x, point.y)
      ctx.lineTo(end.x, end.y)
      screen(point, line, 6)
      screen(end, line, 9)
      ctx.moveTo(point.x, point.y)
      ctx.lineTo(end.x, end.y)
    }
    ctx.stroke()
  }
  if (original && model) {
    for (const part of model.parts) {
      if (part.triangles.length) {
        ctx.strokeStyle = '#bdb0c07a'
        ctx.beginPath()
        const step = Math.max(1, Math.ceil(part.triangles.length / 15000)) * 3
        for (let i = 0; i < part.triangles.length; i += step) {
          screen(point, part.positions, part.triangles[i]! * 3)
          ctx.moveTo(point.x, point.y)
          for (let j = 1; j <= 3; j++) {
            screen(point, part.positions, part.triangles[i + (j % 3)]! * 3)
            ctx.lineTo(point.x, point.y)
          }
        }
        ctx.stroke()
      } else {
        const step = Math.max(1, Math.ceil(part.positions.length / 30000)) * 3
        for (let i = 0; i < part.positions.length; i += step) {
          screen(point, part.positions, i)
          ctx.fillStyle = color.fromArray(part.colors, i).getStyle()
          ctx.fillRect(point.x, point.y, 2, 2)
        }
      }
    }
  } else if (cloud) {
    const step = Math.max(1, Math.ceil(cloud.sizes.length / 16000))
    for (let index = 0; index < cloud.sizes.length; index += step) {
      const i = index * 3
      screen(point, cloud.positions, i)
      if (point.z < -1 || point.z > 1) continue
      const [px, py, pz] = [cloud.positions[i]!, cloud.positions[i + 1]!, cloud.positions[i + 2]!]
      let t = 0
      switch (style.colorMode) {
        case 'Height gradient':
          t = py * 0.39 + 0.5
          break
        case 'Depth gradient':
          t = pz * 0.39 + 0.5
          break
        case 'Radial gradient':
          t = Math.hypot(px, pz) * 0.72
          break
        case 'Distance from center':
          t = Math.hypot(px, py, pz) * 0.67
          break
        case 'Seeded random palette':
          t = cloud.sizes[index]!
          break
      }
      color.copy(first).lerp(second, Math.max(0, Math.min(1, t)))
      if (style.colorMode === 'Original model colors') color.fromArray(cloud.colors, i)
      if (style.colorMode === 'Normal-based colors')
        color.setRGB(
          0.5 + 0.5 * cloud.normals[i]!,
          0.5 + 0.5 * cloud.normals[i + 1]!,
          0.5 + 0.5 * cloud.normals[i + 2]!,
        )
      const size = Math.max(
        0.65,
        style.size * 0.5 * (1 + ((cloud.sizes[index]! - 0.5) * style.variation) / 100),
      )
      ctx.globalAlpha = (style.opacity / 100) * (1 - (style.fade / 100) * Math.max(0, (point.z + 1) / 2))
      ctx.fillStyle = color.getStyle()
      ctx.strokeStyle = ctx.fillStyle
      ctx.beginPath()
      if (style.shape === 'Square') ctx.rect(point.x - size, point.y - size, 2 * size, 2 * size)
      else if (style.shape === 'Diamond') {
        ctx.moveTo(point.x - size, point.y)
        ctx.lineTo(point.x, point.y - size)
        ctx.lineTo(point.x + size, point.y)
        ctx.lineTo(point.x, point.y + size)
        ctx.closePath()
      } else if (style.shape === 'Cross') {
        ctx.rect(point.x - size, point.y - size / 3, size * 2, (size * 2) / 3)
        ctx.rect(point.x - size / 3, point.y - size, (size * 2) / 3, size * 2)
      } else ctx.arc(point.x, point.y, size, 0, Math.PI * 2)
      if (style.shape === 'Ring') ctx.stroke()
      else ctx.fill()
    }
  }
  ctx.restore()
}
