import {
  Texture,
  BufferAttribute,
  BufferGeometry,
  Camera,
  Mesh,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
} from 'three'
import { surface } from './surfaces'
import { background, vertex, fragment } from './cinemaShaders'

function lettering() {
  const mask = document.createElement('canvas')
  mask.width = 900
  mask.height = 240
  const ctx = mask.getContext('2d')!
  ctx.font = '900 210px Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('DOTIFY', 450, 194)
  const pixels = ctx.getImageData(0, 0, 900, 240).data
  const indices = []
  for (let i = 3; i < pixels.length; i += 4) if (pixels[i]! > 128) indices.push(i >> 2)
  return indices
}

function sculpture(compact: boolean) {
  const geometry = new BufferGeometry()
  const columns = compact ? 280 : 460,
    rows = compact ? 85 : 150,
    count = columns * rows
  const glyph = lettering()
  const attributes = ['position', 'sphere', 'letters', 'knot', 'wave', 'seed']
  const arrays = attributes.map(() => new Float32Array(count * 3))
  let state = 71
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  const { sin, cos, PI } = Math
  for (let i = 0; i < count; i++) {
    const u = (i % columns) / columns,
      v = Math.floor(i / columns) / rows
    const a = u * PI * 2,
      b = v * PI * 2
    // A pleated annulus with a continuously twisting elliptical cross section.
    const twist = 1.5 * a + 0.35 * sin(3 * a),
      band = 0.43 * cos(b),
      lip = 0.14 * sin(b)
    const r = 0.69 + band * cos(twist) - lip * sin(twist)
    arrays[0]!.set([r * cos(a), r * sin(a), band * sin(twist) + lip * cos(twist) + 0.22 * sin(3 * a)], 3 * i)
    arrays[1]!.set(surface(0, u, v, 0, 0), 3 * i)
    const px = glyph[Math.floor(random() * glyph.length)]!
    arrays[2]!.set(
      [((px % 900) - 450) / 350, (120 - Math.floor(px / 900)) / 350, (random() - 0.5) * 0.05],
      3 * i,
    )
    arrays[3]!.set(surface(7, u, v, 1, 0), 3 * i)
    const x = (u - 0.5) * 2.45
    arrays[4]!.set(
      [x, 0.46 * sin(x * 4 + b * 0.6) + 0.15 * sin(b * 2) + 0.13 * x, 0.58 * cos(b + x * 2)],
      3 * i,
    )
    arrays[5]!.set([random(), random(), random()], 3 * i)
  }
  attributes.forEach((key, i) => geometry.setAttribute(key, new BufferAttribute(arrays[i]!, 3)))
  return geometry
}
export function createCinema(canvas: HTMLCanvasElement, image: HTMLImageElement) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, powerPreference: 'low-power' })
  if (!gl) throw Error('WebGL 2 unavailable')
  const renderer = new WebGLRenderer({ canvas, context: gl, alpha: true })
  const camera = new Camera(),
    scene = new Scene()
  const debug = gl.getExtension('WEBGL_debug_renderer_info')
  const software =
    debug && /swiftshader|llvmpipe|software/i.test(String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)))
  const compact = matchMedia('(max-width: 900px)').matches || navigator.hardwareConcurrency <= 4
  const photo = new Texture(image)
  photo.needsUpdate = true
  const uniforms = {
    portraitMap: { value: photo },
    WIDTH: { value: 1 },
    HEIGHT: { value: 1 },
    phase: { value: 0 },
    aspect: { value: 1 },
    phone: { value: 0 },
    day: { value: 0 },
    rtl: { value: 1 },
    size: { value: 1 },
  }
  const field = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      uniforms,
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: background,
      depthWrite: false,
      transparent: true,
    }),
  )
  const dots = new Points(
    sculpture(compact),
    new ShaderMaterial({
      uniforms,
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    }),
  )
  dots.frustumCulled = field.frustumCulled = false
  dots.renderOrder = 1
  scene.add(field, dots)
  renderer.debug.onShaderError = () => {
    throw Error('Shader failure')
  }
  return {
    draw(phase: number) {
      const width = canvas.clientWidth,
        height = canvas.clientHeight
      if (!width || !height || gl.isContextLost()) return
      const mobile = width <= 900 && height > width
      const ratio = Math.min(
        devicePixelRatio,
        mobile ? 1.6 : 1.25,
        Math.sqrt((software ? (mobile ? 320000 : 650000) : 1550000) / (width * height)),
      )
      const w = Math.round(width * ratio),
        h = Math.round(height * ratio)
      if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false)
      uniforms.phase.value = phase
      uniforms.WIDTH.value = w
      uniforms.HEIGHT.value = h
      uniforms.aspect.value = width / height
      uniforms.phone.value = Number(mobile)
      uniforms.rtl.value = document.dir === 'rtl' ? -1 : 1
      uniforms.day.value = Number(document.documentElement.dataset.theme === 'light')
      uniforms.size.value =
        ratio * Math.max(0.84, Math.min(1.35, width / (mobile ? 390 : 1440))) * (mobile ? 1.72 : 2.12)
      renderer.render(scene, camera)
    },
    dispose() {
      for (const object of [dots, field]) {
        object.geometry.dispose()
        object.material.dispose()
      }
      photo.dispose()
      renderer.dispose()
    },
  }
}
