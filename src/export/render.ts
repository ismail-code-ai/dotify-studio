import { Matrix4, Vector3, PerspectiveCamera, OrthographicCamera, Object3D } from 'three'
import { evaluate, clamp } from '../motion/model'
import { particleFrame, type Pointer } from '../motion/frame'
import { points } from '../motion/match'
import type { Scene, Options } from './scene'
export type Mark = {
  x: number
  y: number
  z: number
  u: number
  v: number
  r: number
  color: string
  alpha: number
  id: number
}
export function sample(scene: Scene, o: Options, t: number, pointer?: Pointer) {
  const { a, b, project: p } = scene
  const n = Math.min(o.count, a.sizes.length)
  const world = new Object3D()
  let data = a,
    opacity = 1,
    size = 1
  const matrix = scene.matrix ? new Matrix4().fromArray(scene.matrix) : null
  let projection = matrix
  const aspect = o.width / o.height
  const fit = o.fit === 'Fill' ? Math.min(1, 1 / aspect) : Math.max(1, 1 / aspect)
  if (p && b && !o.original) {
    const result = evaluate(p, t),
      v = result.values
    data = points(n)
    particleFrame(p, result, a, b, data, n, pointer)
    const deg = Math.PI / 180
    world.position.set(v['Position X'] ?? 0, v['Position Y'] ?? 0, v['Position Z'] ?? 0)
    world.rotation.set(
      (v['Rotation X'] ?? 0) * deg,
      (v['Rotation Y'] ?? 0) * deg,
      (v['Rotation Z'] ?? 0) * deg,
    )
    world.scale.setScalar(Math.max(0.001, v.Scale!))
    world.updateMatrix()
    const span = 1.65 * fit
    const cam =
      p.projection === 'Perspective'
        ? new PerspectiveCamera(44, aspect, 0.01, 100)
        : new OrthographicCamera(-span * aspect, span * aspect, span, -span, 0.01, 100)
    cam.position
      .set(v['Camera X'] ?? 0, v['Camera Y'] ?? 0, v['Camera Z']! * fit)
      .applyAxisAngle(new Vector3(0, 1, 0), (v.Orbit ?? 0) * deg)
    cam.zoom = Math.max(0.01, v.Zoom!)
    cam.lookAt(v['Target X'] ?? 0, v['Target Y'] ?? 0, v['Target Z'] ?? 0)
    cam.rotateZ((v.Roll ?? 0) * deg)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    projection = new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    opacity = clamp(v.Opacity!) * 0.8
    size = Math.max(0.1, v.Size!) * fit
  }
  const factor =
    (o.fit === 'Fill' ? Math.max : Math.min)(o.width / scene.aspect, o.height) * (1 - (2 * o.padding) / 100)
  const xyz = new Vector3(),
    screen = new Vector3(),
    up = new Vector3(0, 1, 0)
  return {
    n,
    at(i: number): Mark {
      const id = p ? i : Math.floor((i * a.sizes.length) / n),
        j = id * 3
      xyz.fromArray(data.positions, j).applyMatrix4(world.matrix)
      screen.copy(xyz)
      if (o.yaw) screen.applyAxisAngle(up, o.yaw)
      if (projection) screen.applyMatrix4(projection)
      const motion = !!p && !!projection
      const width = motion
        ? o.width * (1 - (2 * o.padding) / 100)
        : matrix
          ? factor * scene.aspect
          : factor * 2
      const height = motion ? o.height * (1 - (2 * o.padding) / 100) : matrix ? factor : factor * 2
      const depth = projection
        ? projection.elements[3]! * xyz.x +
          projection.elements[7]! * xyz.y +
          projection.elements[11]! * xyz.z +
          projection.elements[15]!
        : 1
      const radius = motion
        ? (((data.sizes[id]! * size * 2) / Math.max(0.2, depth)) * Math.min(width, height)) / 600
        : data.sizes[id]! * factor
      let color = 0
      for (let k = 0; k < 3; k++) color = color * 256 + Math.round(255 * clamp(data.colors[j + k]!))
      return {
        id,
        x: xyz.x,
        y: xyz.y,
        z: xyz.z,
        u: o.width / 2 + (screen.x * width * o.zoom) / 2,
        v: o.height / 2 - (screen.y * height * o.zoom) / 2,
        r:
          projection &&
          (depth <= 0 || !Number.isFinite(screen.x + screen.y + screen.z) || Math.abs(screen.z) > 1)
            ? 0
            : radius * o.zoom,
        color: '#' + color.toString(16).padStart(6, '0'),
        alpha: scene.alpha?.[id] ?? opacity,
      }
    },
  }
}
export function path(shape: string, x: number, y: number, r: number, precision: number) {
  const f = (v: number) => +v.toFixed(precision)
  if (shape === 'diamond')
    return (
      'M' +
      f(x) +
      ' ' +
      f(y - r) +
      'L' +
      f(x + r) +
      ' ' +
      f(y) +
      ' ' +
      f(x) +
      ' ' +
      f(y + r) +
      ' ' +
      f(x - r) +
      ' ' +
      f(y) +
      'Z'
    )
  if (shape === 'cross') {
    const a = f((r * 2) / 3)
    return (
      'M' +
      f(x - r / 3) +
      ' ' +
      f(y - r) +
      'v' +
      a +
      'h-' +
      a +
      'v' +
      a +
      'h' +
      a +
      'v' +
      a +
      'h' +
      a +
      'v-' +
      a +
      'h' +
      a +
      'v-' +
      a +
      'h-' +
      a +
      'v-' +
      a +
      'Z'
    )
  }
  if (shape === 'square')
    return 'M' + f(x - r) + ' ' + f(y - r) + 'h' + f(r * 2) + 'v' + f(r * 2) + 'h-' + f(r * 2) + 'Z'
  const circle = (r: number) =>
    'M' +
    f(x - r) +
    ' ' +
    f(y) +
    'a' +
    f(r) +
    ' ' +
    f(r) +
    ' 0 1 0 ' +
    f(2 * r) +
    ' 0a' +
    f(r) +
    ' ' +
    f(r) +
    ' 0 1 0 -' +
    f(2 * r) +
    ' 0Z'
  return circle(r) + (shape === 'ring' ? circle(r * 0.55) : '')
}
export type Surface = HTMLCanvasElement | OffscreenCanvas
export function draw(canvas: Surface, scene: Scene, o: Options, t: number, pointer?: Pointer) {
  const c = canvas.getContext('2d')!
  const w = canvas.width,
    h = canvas.height
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.clearRect(0, 0, w, h)
  c.globalAlpha = 1
  c.globalCompositeOperation = 'source-over'
  if (o.mode !== 'Transparent') {
    const g = c.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, o.background)
    g.addColorStop(1, o.second)
    c.fillStyle = o.mode === 'Gradient' ? g : o.background
    c.fillRect(0, 0, w, h)
  }
  c.scale(w / o.width, h / o.height)
  const frame = sample(scene, o, t, pointer)
  const shape = (o.shape === 'Source' ? scene.shape : o.shape).toLowerCase()
  if (scene.project) c.globalCompositeOperation = 'lighter'
  for (let i = 0; i < frame.n; i++) {
    const { u, v, r, color, alpha } = frame.at(i)
    if (!(r > 0)) continue
    c.fillStyle = color
    c.globalAlpha = alpha
    if (shape === 'circle' || shape === 'soft glow') {
      c.beginPath()
      c.arc(u, v, r, 0, Math.PI * 2)
      c.fill()
    } else if (shape === 'square') c.fillRect(u - r, v - r, 2 * r, 2 * r)
    else c.fill(new Path2D(path(shape, u, v, r, 4)), 'evenodd')
  }
}
