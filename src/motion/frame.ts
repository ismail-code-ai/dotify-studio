import { clamp, evaluate, type Project } from './model'
import type { Points } from './match'
const { sin, cos, sqrt, abs } = Math
export type Pointer = { x: number; y: number; weight: number }
export function particleFrame(
  p: Project,
  frame: ReturnType<typeof evaluate>,
  a: Points,
  b: Points,
  out: Points,
  count: number,
  pointer?: Pointer,
) {
  const v = frame.values,
    field = p.pointer
  for (let i = 0; i < count; i++) {
    const j = i * 3
    const hash = Math.imul(i + p.seed, 0x45d9f3b)
    const r = ((hash ^ (hash >>> 16)) >>> 0) / 4294967296
    const q = (Math.imul(hash, 2654435761) >>> 0) / 4294967296
    const angle = q * 6.283185
    const u = cos(angle),
      w = sin(angle)
    const m = clamp(((v.Morph ?? 0) - p.stagger * r) / (1 - p.stagger))
    const bend = 4 * m * (1 - m)
    let x =
      a.positions[j]! * (1 - m) +
      b.positions[j]! * m +
      bend * (p.scatter * u + (p.path === 'Spiral' ? cos(m * 6.28) * 0.5 : 0))
    let y =
      a.positions[j + 1]! * (1 - m) +
      b.positions[j + 1]! * m +
      bend * (p.scatter * w + (p.path === 'Arc' ? 0.6 : p.path === 'Spiral' ? sin(m * 6.28) * 0.5 : 0))
    let z = a.positions[j + 2]! + (p.depth ? m : 0) * (b.positions[j + 2]! - a.positions[j + 2]!)
    let size =
      (0.55 + abs(a.sizes[i]!) * (1 - (p.sizeMix ? m : 0)) + abs(b.sizes[i]!) * (p.sizeMix ? m : 0)) * 0.7
    let opacity = 1,
      hue = 0
    for (const { id, t, phase, power } of frame.layers) {
      const d = sqrt(x * x + y * y + z * z) + 0.0001,
        s = sin(phase + angle),
        f = power * t,
        h = power * (1 - t)
      let spin = 0,
        scale = 1
      switch (id) {
        case 0:
          spin = h * (3 + d)
          scale += h * (1 + r)
          z += h * w * 2
          break
        case 1:
          spin = -f * (3 + d)
          scale += f * (1 + r)
          z -= f * w * 2
          break
        case 2:
          x += h * u * 2
          y += h * w * 2
          z += h * (r - 0.5) * 4
          break
        case 3:
          scale -= h
          break
        case 4:
          x += h * Math.sign(x) * 2
          y += h * Math.sign(y) * 0.6
          break
        case 5:
          scale += h * cos(phase) * 2
          spin = h * sin(phase)
          break
        case 6:
          scale += f * (0.3 + 3 * r)
          x += f * u
          y += f * w - f * t
          break
        case 7:
          scale -= f
          spin = f * 3
          break
        case 8:
          scale += f / d
          break
        case 9:
          x += f * (1 + r)
          y += f * w * 0.4
          break
        case 10:
          x += f * sin(Math.floor(y * 6))
          y += f * cos(Math.floor(x * 6))
          break
        case 11: {
          const k = clamp((t - r) * 3) * power
          x += k * u
          y += k * 2
          opacity -= k
          break
        }
        case 12:
          x += f * (1 + q)
          y += f * (r + w)
          opacity -= f * r
          break
        case 13:
          y -= f * t * (1 + r) * 2
          break
        case 14:
          y += power * 0.3 * sin(x * 5 + phase)
          break
        case 15:
          x += power * 0.3 * sin(y * 5 + phase)
          break
        case 16:
          scale += power * 0.24 * sin(d * 7 - phase)
          break
        case 17:
          z += power * 0.4 * sin(x * 4 + y * 3 + phase)
          x += power * 0.16 * sin(y * 4 + phase)
          break
        case 18:
          y += (power * 0.24 * cos(d * 11 - phase)) / (1 + d)
          break
        case 19:
          scale += power * 0.17 * sin(phase)
          break
        case 20:
          scale += power * 0.3 * Math.max(0, sin(phase)) ** 4
          break
        case 21:
          spin = power * y * sin(phase) * 2
          break
        case 22:
          spin = (power * phase) / (0.4 + d)
          break
        case 23:
          spin = power * (phase + y * 4)
          y += power * 0.2 * s
          scale += power * y * 0.3
          break
        case 24:
          spin = power * phase
          break
        case 25:
          spin = (power * phase) / (0.25 + sqrt(x * x + y * y))
          break
        case 26:
          spin = power * phase
          scale += power * 0.5 * sin(phase + d)
          break
        case 27:
          x += power * 0.32 * s
          y += power * 0.32 * cos(2 * phase + angle)
          z += power * 0.4 * sin(phase + r * 8)
          break
        case 28:
          spin = power * (phase + z * 3)
          z += power * 0.5 * s
          break
        case 29:
          x += power * 0.4 * sin(phase + cos(y * 3))
          y += power * 0.4 * cos(phase + x * 3)
          break
        case 30:
          y += power * 0.22 * s
          x += power * 0.08 * cos(phase + r * 7)
          break
        case 31:
          y -= f * (1 + r) * 2
          break
        case 32:
          y += f * (1 + r) * 2
          break
        case 33:
          x += power * (sin(phase + y) + 0.2 * s)
          break
        case 34:
          x += power * 0.3 * sin(phase * 3 + y * 7 + angle)
          y += power * 0.2 * cos(phase * 2 + x * 8)
          break
        case 35:
          y -= f * (1 + r)
          x += power * 0.2 * s
          break
        case 36:
          y -= f * (3 + q * 2)
          x += f * 0.4
          size *= 0.4 + r
          break
        case 37:
          z += power * s
          x += power * 0.4 * cos(phase + angle)
          y += power * 0.3 * sin(phase + r * 8)
          break
        case 38:
          size *= 1 + 0.7 * power * sin(phase + d * 3)
          break
        case 39:
          hue += power * (0.5 + 0.5 * sin(x * 3 + phase))
          break
        case 40:
          hue += power * (0.5 + 0.5 * cos(phase + y))
          break
        case 41:
          opacity *= 1 - h
          break
        case 42:
          opacity *= 1 - power * (1 - clamp((t - (i / count) * 0.8) * 5))
          break
        case 43:
          size *= 1 + power * Math.max(0, s) ** 6
          opacity *= 1 - power * 0.65 * (1 - s * s)
          break
      }
      if (spin) {
        const old = x
        x = x * cos(spin) - y * sin(spin)
        y = old * sin(spin) + y * cos(spin)
      }
      x *= scale
      y *= scale
      z *= scale
    }
    if (pointer?.weight && field.mode !== 'Off') {
      const dx = pointer.x - x,
        dy = pointer.y - y,
        d = sqrt(dx * dx + dy * dy) + 0.001
      const force =
        pointer.weight * field.intensity * field.force * clamp(1 - d / field.radius) ** field.falloff
      let radial = 0
      switch (field.mode) {
        case 'Attract':
          radial = force
          break
        case 'Repel':
          radial = -force
          break
        case 'Follow':
          radial = force * d * 2
          break
        case 'Magnetic':
          radial = force * sin(d * 15)
          break
        case 'Ripple':
          radial = force * cos(d * 28 - pointer.weight * 9)
          break
        case 'Vortex':
          x -= dy * force * 4
          y += dx * force * 4
          break
        case 'Displace':
          x += force * cos(field.direction)
          y += force * sin(field.direction)
          break
        case 'Scatter':
          x += force * u
          y += force * w
          break
        case 'Deform':
          z += force
          y -= force * 0.5
          break
        case 'Impulse':
          radial = -force * 2
          break
      }
      x += (dx / d) * radial
      y += (dy / d) * radial
    }
    out.positions[j] = x
    out.positions[j + 1] = y
    out.positions[j + 2] = z
    out.sizes[i] = Math.max(0, size)
    for (let k = 0; k < 3; k++) {
      const mix = p.colorMix ? m : 0
      const c = a.colors[j + k]! * (1 - mix) + b.colors[j + k]! * mix
      const tint = ((v.Color! >> (16 - k * 8)) & 255) / 255
      out.colors[j + k] = clamp(opacity) * clamp((0.52 + 0.48 * c) * (tint * (1 - hue) + (1 - tint) * hue))
    }
  }
}
