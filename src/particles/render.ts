import type { Point, SceneId } from '../engines/procedural'

export type View = {
  scene: SceneId
  size: number
  opacity: number
  rotation: number
  tilt: number
  zoom: number
  tint: string
  background: string
  shape: 'circle' | 'square' | 'cross'
  pointerX?: number
  pointerY?: number
}

export const defaultView: Omit<View, 'scene'> = {
  size: 1.12, opacity: 0.95, rotation: 0, tilt: 0, zoom: 1,
  tint: '#f5f5f5', background: '#101010', shape: 'circle',
}

export function projectPoint(point: Point, yaw: number, pitch: number) {
  return project(point, Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch))
}

function project(point: Point, cosY: number, sinY: number, cosP: number, sinP: number) {
  const x = point.x * cosY + point.z * sinY
  const z = point.z * cosY - point.x * sinY
  return { x, y: point.y * cosP - z * sinP, z: point.y * sinP + z * cosP }
}

export function paintParticles(ctx: CanvasRenderingContext2D, width: number, height: number, points: Point[], view: View, pixelRatio = 1, capture?: (x:number,y:number,r:number,color:string,alpha:number)=>void) {
  ctx.fillStyle = view.background
  ctx.fillRect(0, 0, width, height)

  const cx = width / 2
  const cy = height / 2
  const scale = Math.min(width / 3.1, height / 2.06) * view.zoom
  const pointScale = Math.min(1.85, Math.max(0.58, scale / (173 * pixelRatio))) * view.size * pixelRatio
  const yaw = view.rotation * Math.PI / 180 + (view.pointerX ?? 0) * 0.23
  const pitch = view.tilt * Math.PI / 180 + (view.pointerY ?? 0) * 0.18
  const cosY = Math.cos(yaw)
  const sinY = Math.sin(yaw)
  const cosP = Math.cos(pitch)
  const sinP = Math.sin(pitch)

  for (const point of points) {
    const p = project(point, cosY, sinY, cosP, sinP)
    const sphere = point.kind === 'core'
    if (sphere && p.z < -0.035) continue
    if (view.scene === 'orbit' && !sphere) {
      const distanceSquared = p.x * p.x + p.y * p.y
      if (distanceSquared < 0.675 ** 2 && p.z < Math.sqrt(0.675 ** 2 - distanceSquared)) continue
    }

    const perspective = 1 + p.z * 0.09
    const x = cx + p.x * scale * perspective
    const y = cy - p.y * scale * perspective
    const radius = (0.23 + point.grain * 0.39 + point.light * 0.29) * pointScale
    if (x < -radius || y < -radius || x > width + radius || y > height + radius) continue

    ctx.fillStyle = point.kind === 'accent' ? '#ff641e' : view.tint
    ctx.globalAlpha = Math.min(1, Math.max(0.035, point.light + (sphere ? Math.max(0, 0.19 - p.z * 0.28) : 0) + (point.kind === 'accent' ? 0.15 : 0)) * (0.74 + point.grain * 0.34) * view.opacity)
    if (capture) {
      capture(x, y, radius, ctx.fillStyle, ctx.globalAlpha)
      continue
    }
    if (view.shape === 'square') {
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    } else if (view.shape === 'cross') {
      ctx.fillRect(x - radius, y - radius / 3, radius * 2, radius * 2 / 3)
      ctx.fillRect(x - radius / 3, y - radius, radius * 2 / 3, radius * 2)
    } else {
      ctx.beginPath()
      ctx.arc(x, y, radius, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.globalAlpha = 1
}

export function paintOrbitalSurface(ctx: CanvasRenderingContext2D, width: number, height: number, background: string) {
  ctx.fillStyle = background
  ctx.fillRect(0, 0, width, height)
  const cx = width / 2
  const cy = height / 2
  const scale = Math.min(width / 3.1, height / 2.06)
  const sphere = scale * 0.68
  const ringPath = (half: 'back' | 'front') => {
    for (let index = 0; index < 7; index++) {
      const radius = scale * (0.93 + index * 0.08)
      ctx.beginPath()
      ctx.ellipse(cx, cy, radius, radius * 0.31, -0.43, half === 'back' ? Math.PI : 0, half === 'back' ? Math.PI * 2 : Math.PI)
      ctx.lineWidth = scale * 0.038
      ctx.strokeStyle = index >= 4 && half === 'front' ? '#b74d24' : (index % 2 ? '#737373' : '#9a9a9a')
      ctx.stroke()
    }
  }
  ringPath('back')
  const shade = ctx.createRadialGradient(cx - sphere * 0.42, cy - sphere * 0.45, 0, cx + sphere * 0.14, cy + sphere * 0.15, sphere * 1.12)
  shade.addColorStop(0, '#eeeeee')
  shade.addColorStop(0.49, '#919191')
  shade.addColorStop(0.91, '#292929')
  shade.addColorStop(1, '#494949')
  ctx.fillStyle = shade
  ctx.beginPath()
  ctx.arc(cx, cy, sphere, 0, Math.PI * 2)
  ctx.fill()
  ringPath('front')
}
