import { useEffect, useRef } from 'react'
import { surface, field } from './surfaces'
type Config = {
  id: number
  effect?: number
  paused?: boolean
  count?: number
  color?: string
  accent?: string
  scale?: number
  rotation?: number
  speed?: number
  noise?: number
  influence?: number
  quality?: number
  progress?: number
  evolve?: boolean
}
const jobs = new Set<(now: number) => void>()
let raf = 0
function animate(now: number) {
  raf = 0
  if (document.hidden) return
  jobs.forEach((job) => job(now))
  if (jobs.size) raf = requestAnimationFrame(animate)
}
function wake() {
  if (!raf && jobs.size) raf = requestAnimationFrame(animate)
}
document.addEventListener('visibilitychange', wake)
export function Study(props: Config) {
  const el = useRef<HTMLCanvasElement>(null)
  const config = useRef(props)
  const invalidate = useRef(() => {})
  useEffect(() => {
    config.current = props
    invalidate.current()
  }, [props])
  useEffect(() => {
    const canvas = el.current!,
      ctx = canvas.getContext('2d', { alpha: true, willReadFrequently: true })!
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    let active = false,
      dirty = true,
      time = 0,
      last = 0,
      mx = 0,
      my = 0,
      tx = 0,
      ty = 0,
      budget = 1
    const draw = (now: number) => {
      const {
        id,
        effect = 0,
        paused,
        count = 34000,
        color = '#f4f5f7',
        accent = '#ff641e',
        scale = 1,
        rotation = 0,
        speed = 1,
        noise = 1,
        influence = 1,
        quality = 1,
        progress,
        evolve,
      } = config.current
      const still = reduce.matches || paused || progress !== undefined || speed === 0
      if (!dirty && still) {
        jobs.delete(draw)
        return
      }
      if (!dirty && now - last < 32) return
      const began = performance.now()
      if (!still) {
        time += Math.min(0.05, (now - last) / 1000) * speed
        mx += (tx - mx) * 0.11
        my += (ty - my) * 0.11
      }
      last = now
      dirty = false
      const t = progress === undefined ? time * 0.48 : progress * 6.28
      const W = canvas.width,
        H = canvas.height,
        small = canvas.clientWidth < 600
      const R = Math.min(W, H) * 0.415 * scale,
        turn = rotation + (id === 22 ? 0 : 0.3 + t * 0.32 + mx * 0.55 * influence)
      const { sin, cos } = Math,
        cs = cos(turn),
        sn = sin(turn),
        tilt = id === 22 ? 0 : -0.49 + 0.18 * sin(t) + my * 0.49 * influence,
        ct = cos(tilt),
        st = sin(tilt)
      ctx.clearRect(0, 0, W, H)
      const light = document.documentElement.dataset.theme === 'light'
      const ink = light ? '#171a21' : color
      ctx.fillStyle = ink
      const step = Math.max(6, Math.round(W / 100))
      for (let x = 0; x < W; x += step)
        for (let y = 0; y < H; y += step) {
          const u = (x / W) * 2 - 1,
            v = (y / H) * 2 - 1,
            f = field(effect, u, v, t, mx, my)
          ctx.globalAlpha = 0.04 + f * (effect ? 0.27 : 0.09)
          const side = 0.65 + f * (effect ? 3 : 1.3)
          ctx.fillRect(x, y, side, side)
        }
      const columns = Math.max(
          15,
          Math.round(Math.sqrt((count * budget * quality * (small ? 0.5 : 1)) / 3.4)),
        ),
        rows = Math.floor(columns * 3.4)
      const mix = evolve ? (1 - cos(t * 0.84)) * 0.43 : 0
      for (let i = 0; i < rows * columns; i++) {
        const u = (i % rows) / rows,
          v = Math.floor(i / rows) / columns,
          h = ((Math.imul(i, 1597334677) >>> 0) % 10007) / 10007
        const p = surface(id, u, v, t, h)
        let x = p[0]!,
          y = p[1]!,
          z = p[2]!
        if (mix) {
          const m = surface(4, u, v, t, h)
          x += (m[0]! - x) * mix
          y += (m[1]! - y) * mix
          z += (m[2]! - z) * mix
        }
        const a = x * cs - y * sn,
          b = y * cs + x * sn,
          depth = b * st + z * ct
        const dust = h > 0.935 ? (h - 0.935) * noise * 3 : 0
        const magnify = R * (1 + depth * 0.13)
        const px = W * 0.5 + a * magnify + dust * R * sin(i + t),
          py = H * 0.5 + (b * ct - z * st) * magnify + dust * R * cos(i + t)
        const lum = 0.46 + 0.36 * cos(6.28 * v + u * 31.4 + t) + depth * 0.26
        ctx.fillStyle = sin(6.28 * v + u * 31.4 + t * 0.7) + 0.42 * cos(u * 19 + t) > 0.56 ? accent : ink
        ctx.globalAlpha = Math.max(0.08, Math.min(1, lum + 0.24 * h)) * (dust ? 0.6 : 1)
        const dia = Math.max(0.7, R * (0.003 + 0.004 * h + 0.002 * lum) * (small ? 1.4 : 1))
        ctx.fillRect(px, py, dia, dia)
      }
      if (performance.now() - began > 38 && budget > 0.47 && !still) budget *= 0.88
    }
    const queue = () => {
      dirty = true
      if (active) {
        jobs.add(draw)
        wake()
      }
    }
    invalidate.current = queue
    const resize = new ResizeObserver(() => {
      const ratio = Math.min(1.6, devicePixelRatio)
      canvas.width = Math.max(1, Math.floor(canvas.clientWidth * ratio))
      canvas.height = Math.max(1, Math.floor(canvas.clientHeight * ratio))
      queue()
    })
    resize.observe(canvas)
    const observer = new IntersectionObserver(([entry]) => {
      active = !!entry?.isIntersecting
      if (active) queue()
      else jobs.delete(draw)
    })
    observer.observe(canvas)
    function move(e: PointerEvent) {
      const box = canvas.getBoundingClientRect()
      tx = (2 * (e.clientX - box.left)) / box.width - 1
      ty = (2 * (e.clientY - box.top)) / box.height - 1
      if (config.current.progress !== undefined && config.current.id === 19 && !reduce.matches) {
        mx = tx
        my = ty
        queue()
      }
    }
    function reset() {
      tx = ty = 0
    }
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerleave', reset)
    reduce.addEventListener('change', queue)
    const theme = new MutationObserver(queue)
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => {
      jobs.delete(draw)
      theme.disconnect()
      observer.disconnect()
      resize.disconnect()
      reduce.removeEventListener('change', queue)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerleave', reset)
    }
  }, [])
  return <canvas className="study-canvas" ref={el} aria-hidden="true" />
}
