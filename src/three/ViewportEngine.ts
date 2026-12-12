import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { aim, makeCamera, resizeCamera, type Camera, type CameraPreset } from './camera'
import { paintFallback } from './fallback'
import { particleMaterial, updateMaterial } from './material'
import { appearanceDefaults, type Appearance, type Cloud, type Model, type PreviewMode } from './types'

export type Metrics = {
  ms: number
  fps: number
  draws: number
  geometries: number
  textures: number
  backend: string
  dpr: number
}
export class ViewportEngine {
  private gpu?: T.WebGLRenderer
  private readonly canvas = document.createElement('canvas')
  private readonly fallback = document.createElement('canvas')
  private readonly scene = new T.Scene()
  private readonly content = new T.Group()
  private readonly particleMaterial = particleMaterial()
  private readonly cloudObject = new T.Points(new T.BufferGeometry(), this.particleMaterial)
  private readonly modelObject = new T.Group()
  private readonly grid = new T.GridHelper(3.6, 12, 0x766b81, 0x473f52)
  private readonly axes = new T.AxesHelper(0.67)
  pose() {
    return {
      position: this.camera.position.toArray(),
      target: this.controls.target.toArray(),
      zoom: this.camera.zoom,
    }
  }
  restorePose(pose: ReturnType<ViewportEngine['pose']>) {
    this.camera.position.fromArray(pose.position)
    this.camera.zoom = pose.zoom
    this.camera.updateProjectionMatrix()
    this.controls.target.fromArray(pose.target)
    this.controls.update()
    this.schedule()
  }
  exportCamera() {
    this.camera.updateMatrixWorld()
    this.content.updateMatrixWorld(true)
    const matrix = new T.Matrix4()
      .multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse)
      .multiply(this.content.matrixWorld)
    return { matrix: matrix.toArray(), aspect: this.host.clientWidth / Math.max(1, this.host.clientHeight) }
  }
  private camera: Camera = makeCamera(false)
  private controls: OrbitControls
  private readonly observer: ResizeObserver
  private readonly intersection: IntersectionObserver
  private frame = 0
  private visible = true
  private active = true
  private lost = false
  private disposed = false
  private label = 'Canvas fallback'
  private profileDpr = 1
  private width = 1
  private height = 1
  private appearance = appearanceDefaults
  private cloud?: Cloud
  private model?: Model
  private mode: PreviewMode = 'Particles'
  private orthographic = false
  private markLimit = 32
  private samples: number[] = []
  private lastFrame = 0
  private lastReport = 0
  private scale = 1
  private radius = 1.3
  private lastTap = 0
  private down?: { x: number; y: number; t: number }
  private actualBackend = ''
  private damping = !matchMedia('(prefers-reduced-motion: reduce)').matches

  constructor(
    private host: HTMLElement,
    private status: (text: string) => void,
    private metrics: (stats: Metrics) => void,
  ) {
    this.canvas.className = 'three-render'
    this.fallback.className = 'three-render'
    this.canvas.setAttribute('aria-hidden', 'true')
    this.fallback.setAttribute('aria-hidden', 'true')
    this.host.append(this.canvas, this.fallback)
    this.grid.position.y = -1.35
    this.axes.position.set(-1.28, -1.32, -1.28)
    this.axes.visible = false
    this.content.add(this.cloudObject, this.modelObject)
    this.scene.add(this.content, this.grid, this.axes)
    aim(this.camera, 'Isometric', 5.2, new T.Vector3())
    this.controls = this.orbit()
    this.canvas.addEventListener('webglcontextlost', this.onLost)
    this.canvas.addEventListener('webglcontextrestored', this.onRestored)
    this.host.addEventListener('pointerdown', this.onDown)
    this.host.addEventListener('pointerup', this.onUp)
    this.host.addEventListener('pointercancel', this.onCancel)
    this.host.addEventListener('dblclick', this.onDouble)
    document.addEventListener('visibilitychange', this.schedule)
    this.observer = new ResizeObserver(() => this.resize())
    this.observer.observe(host)
    this.intersection = new IntersectionObserver((entries) => {
      this.visible = !!entries[0]?.isIntersecting
      this.schedule()
    })
    this.intersection.observe(host)
    this.setup()
  }
  private orbit() {
    const controls = new OrbitControls(this.camera, this.host)
    controls.enableDamping = this.damping
    controls.dampingFactor = 0.13
    controls.minDistance = 0.7
    controls.maxDistance = 24
    controls.minZoom = 0.27
    controls.maxZoom = 5
    controls.addEventListener('change', this.schedule)
    controls.update()
    return controls
  }
  private setup() {
    try {
      const gl = this.canvas.getContext('webgl2', {
        alpha: true,
        antialias: false,
        powerPreference: 'default',
      })
      if (gl) {
        this.gpu = new T.WebGLRenderer({ canvas: this.canvas, context: gl, alpha: true, antialias: false })
        this.gpu.outputColorSpace = T.SRGBColorSpace
        this.gpu.debug.onShaderError = () => {
          this.lost = true
          this.label = 'Canvas fallback · shader could not compile'
          this.updateBackend()
        }
        this.markLimit = Math.min(64, (gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE) as Float32Array)[1] ?? 32)
        const info = gl.getExtension('WEBGL_debug_renderer_info')
        this.actualBackend = info
          ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
          : String(gl.getParameter(gl.RENDERER))
      } else this.label = 'Canvas fallback · WebGL 2 unavailable'
    } catch {
      this.gpu?.dispose()
      this.gpu = undefined
      this.label = 'Canvas fallback · renderer could not start'
    }
    this.updateBackend()
    this.resize()
  }
  private updateBackend() {
    const gpu = !!this.gpu && !this.lost
    this.canvas.hidden = !gpu
    this.fallback.hidden = gpu
    this.status(gpu ? 'WebGL 2' : this.label)
    this.schedule()
  }
  private onLost = (event: Event) => {
    event.preventDefault()
    this.lost = true
    this.label = 'Canvas fallback · WebGL context lost'
    this.updateBackend()
  }
  private onRestored = () => {
    this.lost = false
    this.updateBackend()
    this.resize()
  }
  private onDown = (event: PointerEvent) => {
    if (event.isPrimary && event.pointerType === 'touch')
      this.down = { x: event.clientX, y: event.clientY, t: performance.now() }
    else if (!event.isPrimary) {
      this.down = undefined
      this.lastTap = 0
    }
  }
  private onUp = (event: PointerEvent) => {
    if (!this.down || event.pointerType !== 'touch') return
    const start = this.down
    this.down = undefined
    const now = performance.now()
    if (now - start.t < 260 && Math.hypot(event.clientX - start.x, event.clientY - start.y) < 14) {
      if (now - this.lastTap < 330) {
        this.fit()
        this.lastTap = 0
      } else this.lastTap = now
    }
  }
  private onCancel = () => {
    this.down = undefined
    this.lastTap = 0
  }
  private onDouble = () => this.fit()
  private resize() {
    this.width = Math.max(1, this.host.clientWidth)
    this.height = Math.max(1, this.host.clientHeight)
    const dpr = Math.min(devicePixelRatio || 1, this.profileDpr)
    this.gpu?.setPixelRatio(dpr)
    this.gpu?.setSize(this.width, this.height, false)
    this.fallback.width = Math.ceil(this.width * Math.min(dpr, 1.25))
    this.fallback.height = Math.ceil(this.height * Math.min(dpr, 1.25))
    resizeCamera(
      this.camera,
      this.width / (this.mode === 'Compare' ? 2 : 1) / this.height,
      this.mode === 'Compare',
    )
    this.schedule()
  }
  private schedule = () => {
    if (!this.frame && !this.disposed && this.active && this.visible && !document.hidden) {
      this.frame = requestAnimationFrame(this.render)
    }
  }
  private render = (time: number) => {
    this.frame = 0
    if (!this.active || !this.visible || document.hidden || this.disposed) return
    const start = performance.now()
    if (this.lastFrame && time - this.lastFrame < 400) this.samples.push(time - this.lastFrame)
    if (this.samples.length > 32) this.samples.shift()
    this.lastFrame = time
    this.controls.update()
    this.camera.updateMatrixWorld()
    this.content.updateMatrixWorld(true)
    try {
      if (this.gpu && !this.lost) this.drawGpu()
      else this.drawCanvas()
    } catch {
      this.lost = true
      this.label = 'Canvas fallback · rendering interrupted'
      this.updateBackend()
    }
    if (time - this.lastReport > 180 || !this.lastReport) {
      const frames = this.samples
      this.metrics({
        ms: performance.now() - start,
        fps: frames.length > 3 ? 1000 / (frames.reduce((a, b) => a + b, 0) / frames.length) : 0,
        draws: this.gpu && !this.lost ? this.gpu.info.render.calls : 0,
        geometries: this.gpu?.info.memory.geometries ?? 0,
        textures: this.gpu?.info.memory.textures ?? 0,
        backend: this.lost || !this.gpu ? 'Canvas 2D' : this.actualBackend,
        dpr: this.gpu?.getPixelRatio() ?? this.fallback.width / this.width,
      })
      this.lastReport = time
    }
    if (!this.frame) this.lastFrame = 0
  }
  private drawGpu() {
    const gpu = this.gpu!
    gpu.info.reset()
    gpu.info.autoReset = false
    gpu.setClearColor(this.appearance.background, this.mode === 'Transparent' ? 0 : 1)
    gpu.setScissorTest(this.mode === 'Compare')
    const compare = this.mode === 'Compare'
    const half = this.width / 2
    const draws = compare ? 2 : 1
    for (let i = 0; i < draws; i++) {
      const base = (compare && i === 0) || this.mode === 'Original' || this.mode === 'Wireframe'
      this.modelObject.visible = base && !!this.model
      this.cloudObject.visible = !(base && this.model)
      if (this.cloudObject.visible && !this.model) this.cloudObject.scale.z = base ? 0 : 1
      else this.cloudObject.scale.z = 1
      for (const item of this.modelObject.children)
        if (item instanceof T.Mesh) {
          const mat = item.material as T.MeshBasicMaterial
          mat.wireframe = this.mode === 'Wireframe'
        }
      const x = i * half,
        width = compare ? half : this.width
      gpu.setViewport(x, 0, width, this.height)
      if (compare) gpu.setScissor(x, 0, width, this.height)
      gpu.render(this.scene, this.camera)
    }
  }
  private drawCanvas() {
    const ctx = this.fallback.getContext('2d')
    if (!ctx) return
    const width = this.fallback.width,
      height = this.fallback.height
    ctx.clearRect(0, 0, width, height)
    if (this.mode !== 'Transparent') {
      ctx.fillStyle = this.appearance.background
      ctx.fillRect(0, 0, width, height)
    }
    const compare = this.mode === 'Compare',
      half = compare ? width / 2 : width
    for (let i = 0; i < (compare ? 2 : 1); i++) {
      const original = (compare && i === 0) || this.mode === 'Original' || this.mode === 'Wireframe'
      const matrix = this.content.matrixWorld.clone()
      if (original && !this.model) matrix.scale(new T.Vector3(1, 1, 0))
      paintFallback(
        ctx,
        this.camera,
        this.cloud,
        this.model,
        this.appearance,
        matrix,
        half * i,
        half,
        height,
        original,
        this.grid.visible,
      )
    }
  }
  setCloud(cloud?: Cloud, model?: Model) {
    if (cloud !== this.cloud) {
      const needsFit = cloud?.source !== this.cloud?.source
      this.cloud = cloud
      this.cloudObject.geometry.dispose()
      const buffer = new T.BufferGeometry()
      if (cloud) {
        buffer.setAttribute('position', new T.BufferAttribute(cloud.positions, 3))
        buffer.setAttribute('markColor', new T.BufferAttribute(cloud.colors, 3))
        buffer.setAttribute('markNormal', new T.BufferAttribute(cloud.normals, 3))
        buffer.setAttribute('markSize', new T.BufferAttribute(cloud.sizes, 1))
        buffer.computeBoundingSphere()
        this.radius = Math.max(
          0.25,
          (buffer.boundingSphere?.radius ?? 1.3) + (buffer.boundingSphere?.center.length() ?? 0),
        )
        if (needsFit) this.fit(true)
      }
      this.cloudObject.geometry = buffer
    }
    if (this.model !== model) {
      this.model = model
      this.disposeModel()
      for (const part of model?.parts ?? []) {
        const buffer = new T.BufferGeometry().setAttribute(
          'position',
          new T.BufferAttribute(part.positions, 3),
        )
        buffer.setAttribute('color', new T.BufferAttribute(part.colors, 3))
        if (part.triangles.length) {
          buffer.setIndex(new T.BufferAttribute(part.triangles, 1))
          this.modelObject.add(
            new T.Mesh(buffer, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })),
          )
        } else
          this.modelObject.add(
            new T.Points(buffer, new T.PointsMaterial({ size: 0.026, vertexColors: true })),
          )
      }
    }
    this.schedule()
  }
  setView(
    appearance: Appearance,
    mode: PreviewMode,
    orthographic: boolean,
    grid: boolean,
    axes: boolean,
    dpr: number,
    rotation: number[],
    scale: number,
    damping: boolean,
  ) {
    this.appearance = appearance
    this.controls.enableDamping = damping && this.damping
    this.grid.visible = grid
    this.axes.visible = axes
    this.content.rotation.set(
      (rotation[0]! * Math.PI) / 180,
      (rotation[1]! * Math.PI) / 180,
      (rotation[2]! * Math.PI) / 180,
    )
    this.content.scale.setScalar(scale)
    this.scale = scale
    const resized = this.orthographic !== orthographic || this.mode !== mode || this.profileDpr !== dpr
    if (this.orthographic !== orthographic) {
      const position = this.camera.position.clone(),
        target = this.controls.target.clone()
      this.controls.dispose()
      this.camera = makeCamera(orthographic)
      this.camera.position.copy(position)
      this.controls = this.orbit()
      this.controls.target.copy(target)
      this.controls.update()
    }
    this.orthographic = orthographic
    this.mode = mode
    this.profileDpr = dpr
    updateMaterial(
      this.particleMaterial,
      appearance,
      Math.min(devicePixelRatio || 1, dpr),
      !orthographic,
      this.markLimit,
    )
    if (resized) this.resize()
    else this.schedule()
  }
  enabled(value: boolean) {
    this.active = value
    this.controls.enabled = value
    if (value) this.resize()
  }
  preset(which: CameraPreset) {
    aim(
      this.camera,
      which,
      Math.max(2.8, this.camera.position.distanceTo(this.controls.target)),
      this.controls.target,
    )
    this.controls.update()
    this.schedule()
  }
  fit(reset = false) {
    this.controls.target.set(0, 0, 0)
    const direction = this.camera.position.clone().normalize()
    const aspect = this.width / (this.mode === 'Compare' ? 1.2 : 1) / this.height
    const radius = this.radius * this.scale
    const distance = Math.max(1.1, (radius * 3.55) / Math.min(1, aspect))
    this.controls.maxDistance = Math.max(24, distance * 2)
    if (reset) aim(this.camera, 'Isometric', distance, this.controls.target)
    else this.camera.position.copy(direction.multiplyScalar(distance))
    this.camera.zoom = this.camera instanceof T.OrthographicCamera ? (1.5 * Math.min(1, aspect)) / radius : 1
    this.camera.updateProjectionMatrix()
    this.controls.update()
    this.schedule()
  }
  zoom(multiplier: number) {
    if (this.camera instanceof T.OrthographicCamera) {
      this.camera.zoom = Math.max(0.27, Math.min(5, this.camera.zoom / multiplier))
      this.camera.updateProjectionMatrix()
    } else this.camera.position.sub(this.controls.target).multiplyScalar(multiplier).add(this.controls.target)
    this.controls.update()
    this.schedule()
  }
  private disposeModel() {
    for (const item of this.modelObject.children)
      if (item instanceof T.Mesh || item instanceof T.Points) {
        item.geometry.dispose()
        ;(item.material as T.Material).dispose()
      }
    this.modelObject.clear()
  }
  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.frame)
    this.observer.disconnect()
    this.intersection.disconnect()
    this.controls.dispose()
    document.removeEventListener('visibilitychange', this.schedule)
    this.canvas.removeEventListener('webglcontextlost', this.onLost)
    this.canvas.removeEventListener('webglcontextrestored', this.onRestored)
    this.host.removeEventListener('pointerdown', this.onDown)
    this.host.removeEventListener('pointerup', this.onUp)
    this.host.removeEventListener('pointercancel', this.onCancel)
    this.host.removeEventListener('dblclick', this.onDouble)
    this.disposeModel()
    this.particleMaterial.dispose()
    this.cloudObject.geometry.dispose()
    for (const helper of [this.grid, this.axes]) {
      helper.geometry.dispose()
      ;(helper.material as T.Material).dispose()
    }
    this.gpu?.dispose()
    this.gpu?.forceContextLoss()
    this.canvas.remove()
    this.fallback.remove()
  }
}
