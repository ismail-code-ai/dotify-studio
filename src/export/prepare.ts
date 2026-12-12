import { points } from '../motion/match'
import { generateScene } from '../engines/procedural'
import { paintParticles } from '../particles/render'
import { colorModes } from '../three/types'
import { Color } from 'three'
import type { Input, Scene } from './scene'
export function prepare(input: Input): Scene {
  const base = {
    version: 1 as const,
    kind: input.kind,
    time: 0,
    aspect: 1,
    shape: 'Circle',
    background: '#000000',
  }
  if (input.kind === 'Motion') return { ...base, ...input }
  if (input.kind === 'Procedural') {
    const { view, preset } = input
    const canvas = document.createElement('canvas')
    const marks: number[] = []
    paintParticles(
      canvas.getContext('2d')!,
      930,
      618,
      generateScene(preset.id, preset.count, preset.seed),
      { ...view, scene: preset.id },
      1,
      (x, y, r, c, a) => marks.push(x, y, r, parseInt(c.slice(1), 16), a),
    )
    return {
      ...prepare({
        kind: 'Planar',
        marks: new Float32Array(marks),
        width: 930,
        height: 618,
        shape: view.shape,
        background: view.background,
        metadata: input,
      }),
      kind: input.kind,
    }
  }
  if (input.kind === 'Planar') {
    const { marks, width, height } = input
    const a = points(marks.length / 5),
      alpha = new Float32Array(a.sizes.length)
    for (let i = 0; i < a.sizes.length; i++) {
      const k = i * 5
      a.positions[i * 3] = (marks[k]! - width / 2) / height
      a.positions[i * 3 + 1] = 0.5 - marks[k + 1]! / height
      a.sizes[i] = marks[k + 2]! / height
      alpha[i] = marks[k + 4]!
      for (let d = 0; d < 3; d++) a.colors[i * 3 + d] = ((marks[k + 3]! >> (16 - 8 * d)) & 255) / 255
    }
    return {
      ...base,
      a,
      alpha,
      transparent: input.transparent,
      aspect: width / height,
      shape: input.shape,
      background: input.background,
      metadata: input.metadata,
    }
  }
  const { cloud, appearance: v, matrix, aspect } = input
  const a = points(cloud.sizes.length)
  a.positions.set(cloud.positions)
  const first = new Color(v.first),
    second = new Color(v.second),
    color = new Color()
  const mode = colorModes.indexOf(v.colorMode)
  for (let i = 0; i < a.sizes.length; i++) {
    const j = i * 3,
      x = a.positions[j]!,
      y = a.positions[j + 1]!,
      z = a.positions[j + 2]!,
      size = cloud.sizes[i]!
    const depth = matrix[3]! * x + matrix[7]! * y + matrix[11]! * z + matrix[15]!
    const lens =
      matrix[15] === 1 && matrix[11] === 0 ? 1 : Math.min(2.6, Math.max(0.42, 4.4 / Math.max(0.01, depth)))
    a.sizes[i] =
      (v.size *
        (1 + ((size - 0.55) * v.variation) / 100) *
        (v.perspectiveSize ? lens : 1) *
        (1 + ((Math.min(1.35, Math.max(0.45, lens)) - 1) * v.attenuation) / 100)) /
      1200
    const t = [
      0,
      0,
      y * 0.39 + 0.5,
      z * 0.39 + 0.5,
      Math.hypot(x, z) * 0.72,
      Math.hypot(x, y, z) * 0.67,
      0,
      size,
    ][mode]!
    if (mode === 1) color.fromArray(cloud.colors, j)
    else if (mode === 6) color.fromArray(cloud.normals, j).multiplyScalar(0.5).addScalar(0.5)
    else color.copy(first).lerp(second, Math.max(0, Math.min(1, t)))
    color.convertLinearToSRGB().toArray(a.colors, j)
  }
  return {
    ...base,
    a,
    normals: cloud.normals,
    alpha: new Float32Array(a.sizes.length).fill(v.opacity / 100),
    aspect,
    matrix,
    shape: v.shape,
    background: v.background,
    metadata: input.metadata,
  }
}
