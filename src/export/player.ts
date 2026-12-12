import { draw } from './render'
import { parseProject } from './project'
import { advance, clamp } from '../motion/model'
import type { Options, Scene } from './scene'
import type { Pointer } from '../motion/frame'
type Painter = (canvas: HTMLCanvasElement, scene: Scene, o: Options, time: number, pointer?: Pointer) => void
export { sample } from './render'
export function mount(host: HTMLElement, json: string, options: Options, paint: Painter = draw) {
  const scene = parseProject(json),
    p = scene.project,
    o = { ...options }
  const canvas = document.createElement('canvas')
  host.append(canvas)
  const priorHeight = host.style.height
  if (p) {
    if (o.loop !== 'Timeline') p.loop = o.loop
    Object.assign(p.scroll, { distance: o.distance, pin: o.pin, smooth: o.scrub })
  }
  const reduced = o.reduce && matchMedia('(prefers-reduced-motion: reduce)').matches
  Object.assign(canvas.style, {
    display: 'block',
    width: o.responsive ? '100%' : o.width + 'px',
    height: o.fullscreen ? '100dvh' : 'auto',
    aspectRatio: o.width + '/' + o.height,
  })
  let time = o.time,
    playing = !!p && o.autoplay && !reduced && !o.scroll,
    raf = 0,
    last = 0,
    direction = 1,
    left = p?.repeat ?? 1
  const pointer = { x: 0, y: 0, weight: 0 }
  function render() {
    paint(canvas, scene, o, time, pointer)
  }
  function resize() {
    const ratio = Math.min(devicePixelRatio, o.dpr)
    canvas.width = Math.min(4096, Math.max(1, Math.round(canvas.clientWidth * ratio)))
    canvas.height = Math.min(4096, Math.max(1, Math.round(canvas.clientHeight * ratio)))
    render()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  function tick(now: number) {
    raf = 0
    if (!p || !playing) return
    const dt = last ? (now - last) / 1000 : 0
    if (o.adaptive && dt > 0.06 && o.count > 10000) o.count = Math.floor(o.count * 0.9)
    last = now
    const step = advance(p, time, Math.min(0.2, dt) * direction * p.speed, left)
    time = step.next
    left = step.remaining
    if (step.flip) direction *= -1
    playing = !step.done
    render()
    if (playing) raf = requestAnimationFrame(tick)
  }
  function play() {
    if (!p || o.scroll) return
    if (time >= p.duration) time = 0
    playing = true
    last = 0
    left = p.repeat
    if (!raf) raf = requestAnimationFrame(tick)
  }
  function pause() {
    playing = false
    cancelAnimationFrame(raf)
    raf = 0
  }
  function seek(seconds: number) {
    pause()
    time = clamp(seconds, 0, p?.duration ?? 0)
    render()
  }
  function wheel(event: WheelEvent) {
    if (!o.camera || o.scroll) return
    event.preventDefault()
    o.zoom = clamp(o.zoom * Math.exp(-event.deltaY * 0.001), 0.25, 4)
    if (!playing) render()
  }
  canvas.addEventListener('wheel', wheel, { passive: false })
  function move(e: PointerEvent) {
    if (o.camera && e.buttons && e.type === 'pointermove') {
      o.yaw += e.movementX * 0.01
      if (!playing) render()
      return
    }
    if (!o.interactive || !p) return
    const rect = canvas.getBoundingClientRect()
    pointer.x = ((e.clientX - rect.left) / rect.width - 0.5) * 3.3 * Math.max(1, rect.width / rect.height)
    pointer.y = (0.5 - (e.clientY - rect.top) / rect.height) * 3.3 * Math.max(1, rect.height / rect.width)
    pointer.weight = e.type === 'pointerleave' ? 0 : 1
    if (!playing) render()
  }
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerdown', move)
  canvas.addEventListener('pointerleave', move)
  const button = document.createElement('button')
  if (p && o.controls && !o.scroll) {
    button.textContent = 'Play / pause'
    button.onclick = () => (playing ? pause() : play())
    host.append(button)
  }
  function scroll() {
    if (!p) return
    const s = p.scroll
    let t = clamp(
      ((-host.getBoundingClientRect().top / s.distance) * 100 - s.start) / (s.end - s.start) + s.offset,
    )
    if (s.steps) t = Math.round(t * s.steps) / s.steps
    seek((s.reverse ? 1 - t : t) * p.duration)
  }
  if (o.scroll && p && !reduced) {
    host.style.height = 'calc(100vh + ' + p.scroll.distance + 'px)'
    if (p.scroll.pin) Object.assign(canvas.style, { position: 'sticky', top: '0' })
    window.addEventListener('scroll', scroll, { passive: true })
    scroll()
  }
  resize()
  if (playing) play()
  return {
    play,
    pause,
    seek,
    resize,
    dispose() {
      pause()
      observer.disconnect()
      window.removeEventListener('scroll', scroll)
      host.style.height = priorHeight
      button.remove()
      canvas.remove()
    },
  }
}
