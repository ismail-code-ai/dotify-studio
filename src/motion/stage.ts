import * as THREE from 'three'
import { advance, clamp, evaluate, type Project } from './model'
import { points, type Points } from './match'
import { particleFrame } from './frame'

const radians = Math.PI / 180
export class Stage {
  time = 0
  direction = 1
  playing = false
  remaining = 1
  fps = 0
  limit = 0
  private frame = 0
  private last = 0
  private visible = true
  private dirty = true
  private frames = 0
  private measured = 0
  private target = 0
  private pointer = { x: 0, y: 0, weight: 0 }
  private held = false
  private lastInput = 0
  private observer: IntersectionObserver
  private resize: ResizeObserver
  private renderer?: THREE.WebGLRenderer
  private cache = false
  private failed = false
  private scene = new THREE.Scene()
  private geometry = new THREE.BufferGeometry()
  private material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { size: { value: 1 }, alpha: { value: 1 }, pulse: { value: 0 } },
    vertexShader: `attribute vec3 tint; attribute float radius; varying vec3 rgb; uniform float size,pulse;
void main(){rgb=tint;vec3 pos=position*(1.+pulse);vec4 eye=modelViewMatrix*vec4(pos,1.);gl_Position=projectionMatrix*eye;gl_PointSize=radius<=0.?0.:clamp(radius*size*4./max(.2,-eye.z),1.,24.);if(radius<=0.)gl_Position.w=-1.;}`,
    fragmentShader: `varying vec3 rgb;uniform float alpha;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(rgb,alpha*(1.-smoothstep(.28,.5,d)));}`,
  })
  private mesh = new THREE.Points(this.geometry, this.material)
  private perspective = new THREE.PerspectiveCamera(44, 1, 0.01, 100)
  private ortho = new THREE.OrthographicCamera()
  private data?: { a: Points; b: Points; out: Points }
  private p: Project
  private gpu: HTMLCanvasElement
  private cpu: HTMLCanvasElement
  private report: () => void
  constructor(gpu: HTMLCanvasElement, cpu: HTMLCanvasElement, p: Project, report: () => void) {
    this.gpu = gpu
    this.cpu = cpu
    this.p = p
    this.report = report
    this.mesh.frustumCulled = false
    this.scene.add(this.mesh)
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas: gpu, preserveDrawingBuffer: true })
      this.renderer.debug.onShaderError = () => {
        this.failed = true
      }
    } catch {
      this.failed = true
    }
    gpu.addEventListener('webglcontextlost', this.lost)
    gpu.addEventListener('webglcontextrestored', this.restore)
    document.addEventListener('visibilitychange', this.wake)
    this.observer = new IntersectionObserver(([entry]) => {
      this.visible = !!entry?.isIntersecting
      this.wake()
    })
    this.observer.observe(cpu.parentElement!)
    this.resize = new ResizeObserver(this.wake)
    this.resize.observe(cpu.parentElement!)
  }
  snapshot() {
    this.playing = false
    return { kind: 'Motion' as const, project: this.p, time: this.time, a: this.data!.a, b: this.data!.b }
  }
  get fallback() {
    return this.failed || !this.renderer
  }
  private lost = (e: Event) => {
    e.preventDefault()
    this.failed = true
    this.wake()
  }
  private restore = () => {
    this.failed = false
    this.wake()
  }
  setData(a: Points, b: Points) {
    this.geometry.dispose()
    this.geometry = new THREE.BufferGeometry()
    this.mesh.geometry = this.geometry
    const out = points(a.sizes.length)
    this.cache = false
    this.data = { a, b, out }
    this.limit = a.sizes.length
    for (const [key, array, n] of [
      ['position', out.positions, 3],
      ['radius', out.sizes, 1],
      ['tint', out.colors, 3],
    ] as const)
      this.geometry.setAttribute(key, new THREE.BufferAttribute(array, n).setUsage(THREE.DynamicDrawUsage))
    this.wake()
  }
  update(p: Project) {
    const effectChanged = p.tracks.some((track, index) => track.effect !== this.p.tracks[index]?.effect)
    this.cache = false
    if (this.p.pointer.mode !== p.pointer.mode) {
      this.held = false
      this.pointer.weight = 0
    }
    this.p = p
    if (p.scroll.enabled) this.playing = false
    this.time = Math.min(p.duration, this.time)
    this.target = Math.min(p.duration, this.target)
    // A paused effect change can coincide with a sheet resize. Commit the new
    // backing store before paint instead of briefly stretching the old frame.
    if (effectChanged && this.data && this.visible && !document.hidden && !this.playing && !p.scroll.enabled) {
      this.draw()
      return
    }
    this.wake()
  }
  seek(t: number) {
    this.time = clamp(t, 0, this.p.duration)
    this.target = this.time
    this.wake()
  }
  scroll(t: number) {
    this.target = t
    this.wake()
  }
  play(direction: number) {
    this.direction = direction
    this.playing = true
    this.remaining = this.p.repeat
    const [lo, hi] = this.p.loop === 'Region' ? [this.p.from, this.p.to] : [0, this.p.duration]
    if (this.time < lo || this.time > hi || this.time === (direction > 0 ? hi : lo))
      this.time = direction > 0 ? lo : hi
    this.measured = performance.now()
    this.frames = 0
    this.last = 0
    this.wake()
  }
  input(x: number, y: number, down: boolean, leave = false) {
    if (this.p.pointer.mode === 'Off') return
    if (leave) {
      if (!this.held) return
      this.held = false
      this.lastInput = performance.now()
      this.wake()
      return
    }
    if (this.p.pointer.mode === 'Impulse' && !down) return
    const camera = this.p.projection === 'Perspective' ? this.perspective : this.ortho
    const ray = new THREE.Raycaster()
    ray.setFromCamera(new THREE.Vector2(x, y), camera)
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(
      camera.getWorldDirection(new THREE.Vector3()),
      this.mesh.position,
    )
    const hit = ray.ray.intersectPlane(plane, new THREE.Vector3())
    if (!hit) return
    this.mesh.worldToLocal(hit)
    const k = down ? 1 : 1 / (1 + this.p.pointer.damping * 0.1)
    this.pointer.x += (hit.x - this.pointer.x) * k
    this.pointer.y += (hit.y - this.pointer.y) * k
    this.pointer.weight = 1
    this.held = this.p.pointer.mode !== 'Impulse'
    this.lastInput = performance.now()
    this.wake()
  }
  private wake = () => {
    this.dirty = true
    if (!this.visible || document.hidden) {
      this.last = 0
      return
    }
    if (!this.frame) this.frame = requestAnimationFrame(this.tick)
  }
  private tick = (now: number) => {
    this.frame = 0
    if (!this.visible || document.hidden || !this.data) return
    const p = this.p
    const elapsed = this.last ? now - this.last : 0
    if (!this.dirty && this.last && elapsed < 1000 / p.fps - 1) {
      this.frame = requestAnimationFrame(this.tick)
      return
    }
    const dt = Math.min(0.2, elapsed / 1000)
    this.last = now
    if (this.playing) {
      const step = advance(p, this.time, dt * p.speed * this.direction, this.remaining)
      this.time = step.next
      this.remaining = step.remaining
      if (step.flip) this.direction *= -1
      if (step.done) this.playing = false
    }
    if (p.scroll.enabled) {
      const diff = this.target - this.time
      this.time +=
        p.scroll.smooth && Math.abs(diff) > 0.0005 ? diff * (1 - Math.exp((-dt * 8) / p.scroll.smooth)) : diff
    }
    if (!this.held && this.pointer.weight) {
      this.pointer.weight = Math.exp((-(now - this.lastInput) * p.pointer.recovery) / 1000)
      if (this.pointer.weight < 0.005) this.pointer.weight = 0
    }
    this.draw()
    this.frames++
    if (now - this.measured > 650) {
      this.fps = Math.round((1000 * this.frames) / (now - this.measured))
      if (this.playing && this.frames > 2 && this.fps < p.fps * 0.65 && this.limit > 7500)
        this.limit = Math.max(7500, Math.floor(this.limit * 0.7))
      this.frames = 0
      this.measured = now
    }
    const more =
      this.playing ||
      (p.scroll.enabled && this.time !== this.target) ||
      (!this.held && this.pointer.weight > 0)
    if (this.dirty || !more || this.frames % 6 === 0) this.report()
    this.dirty = false
    if (more) this.frame = requestAnimationFrame(this.tick)
    else {
      this.last = 0
      this.measured = now
      this.frames = 0
    }
  }
  private draw() {
    const { a, b, out } = this.data!,
      p = this.p
    const frame = evaluate(p, this.time),
      v = frame.values
    const host = this.cpu.parentElement!,
      width = host.clientWidth,
      height = host.clientHeight
    if (!width || !height) return
    const ratio = width / height,
      dpr = Math.min(devicePixelRatio, width < 600 ? 1.35 : 1.75)
    const camera = p.projection === 'Perspective' ? this.perspective : this.ortho
    const fit = Math.max(1, 1 / ratio)
    this.perspective.aspect = ratio
    this.ortho.top = 1.65 * fit
    this.ortho.bottom = -this.ortho.top
    this.ortho.right = this.ortho.top * ratio
    this.ortho.left = -this.ortho.right
    camera.position
      .set(v['Camera X'] ?? 0, v['Camera Y'] ?? 0, v['Camera Z']! * fit)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), (v.Orbit ?? 0) * radians)
    camera.zoom = Math.max(0.01, v.Zoom!)
    camera.lookAt(v['Target X'] ?? 0, v['Target Y'] ?? 0, v['Target Z'] ?? 0)
    camera.rotateZ((v.Roll ?? 0) * radians)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    this.mesh.position.set(v['Position X'] ?? 0, v['Position Y'] ?? 0, v['Position Z'] ?? 0)
    this.mesh.rotation.set(
      (v['Rotation X'] ?? 0) * radians,
      (v['Rotation Y'] ?? 0) * radians,
      (v['Rotation Z'] ?? 0) * radians,
    )
    this.mesh.scale.setScalar(Math.max(0.001, v.Scale!))
    this.mesh.updateMatrixWorld()
    const count = this.fallback ? Math.min(5000, this.limit) : this.limit
    const pulse =
      !this.fallback && frame.layers.length === 1 && frame.layers[0]?.id === 19 && !this.pointer.weight
        ? frame.layers.shift()
        : undefined
    const reusable =
      !frame.layers.length && !v.Morph && !this.pointer.weight && v.Color === parseInt(p.tint.slice(1), 16)
    const cached = this.cache && reusable
    if (!cached) particleFrame(p, frame, a, b, out, count, this.pointer)
    this.cache = reusable && !this.fallback
    const size = Math.max(0.1, v.Size!) * dpr * fit
    if (!this.fallback) {
      const gl = this.renderer!
      if (this.gpu.width !== Math.floor(width * dpr) || this.gpu.height !== Math.floor(height * dpr))
        gl.setSize(width * dpr, height * dpr, false)
      this.geometry.setDrawRange(0, count)
      if (!cached)
        for (const attribute of Object.values(this.geometry.attributes)) {
          if (!(attribute instanceof THREE.BufferAttribute)) continue
          attribute.clearUpdateRanges()
          attribute.addUpdateRange(0, count * attribute.itemSize)
          attribute.needsUpdate = true
        }
      this.material.uniforms.size!.value = size
      this.material.uniforms.alpha!.value = clamp(v.Opacity!) * 0.8
      this.material.uniforms.pulse!.value = pulse?.power ? pulse.power * 0.17 * Math.sin(pulse.phase) : 0
      try {
        gl.render(this.scene, camera)
      } catch {
        this.failed = true
      }
    }
    this.gpu.hidden = this.fallback
    this.cpu.hidden = !this.fallback
    if (this.fallback) {
      const ctx = this.cpu.getContext('2d')!
      this.cpu.width = width * dpr
      this.cpu.height = height * dpr
      const point = new THREE.Vector3()
      ctx.globalAlpha = clamp(v.Opacity!)
      for (let i = 0; i < count; i++) {
        point
          .fromArray(out.positions, i * 3)
          .applyMatrix4(this.mesh.matrixWorld)
          .project(camera)
        if (Math.abs(point.z) > 1) continue
        ctx.fillStyle =
          'rgb(' + [0, 1, 2].map((k) => Math.round(out.colors[i * 3 + k]! * 255)).join(',') + ')'
        const side = (out.sizes[i]! * size) / fit
        ctx.fillRect(((1 + point.x) * this.cpu.width) / 2, ((1 - point.y) * this.cpu.height) / 2, side, side)
      }
    }
    host.dataset.draws = String(this.renderer?.info.render.calls ?? 0)
    host.dataset.geometry = String(this.renderer?.info.memory.geometries ?? 0)
    host.dataset.textures = String(this.renderer?.info.memory.textures ?? 0)
    host.dataset.time = String(this.time)
    host.dataset.count = String(count)
  }
  dispose() {
    cancelAnimationFrame(this.frame)
    this.resize.disconnect()
    this.observer.disconnect()
    document.removeEventListener('visibilitychange', this.wake)
    this.gpu.removeEventListener('webglcontextlost', this.lost)
    this.gpu.removeEventListener('webglcontextrestored', this.restore)
    this.geometry.dispose()
    this.material.dispose()
    this.renderer?.dispose()
  }
}
