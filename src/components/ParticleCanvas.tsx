import { useEffect, useMemo, useRef } from 'react'
import type { PointerEvent } from 'react'
import { generateScene } from '../engines/procedural'
import type { Preset } from '../presets/procedural'
import { defaultView, paintOrbitalSurface, paintParticles } from '../particles/render'
import type { View } from '../particles/render'

type Props = {
  preset: Preset
  label: string
  interactive?: boolean
  solid?: boolean
  view?: Partial<Omit<View, 'scene'>>
}

export function ParticleCanvas({ preset, label, interactive = false, solid = false, view }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawRef = useRef<() => void>(undefined)
  const pointerRef = useRef({ x: 0, y: 0 })
  const reducedMotion = useRef(false)
  const points = useMemo(
    () => solid ? [] : generateScene(preset.id, preset.count, preset.seed),
    [preset.id, preset.count, preset.seed, solid],
  )

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d', { alpha: false, willReadFrequently: true })
    if (!canvas || !context) return
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let pixelRatio = 1

    const draw = () => {
      frame = 0
      const { width, height } = canvas
      if (!width || !height) return
      const config = { ...defaultView, scene: preset.id, tilt: preset.tilt, ...view }
      if (solid) {
        paintOrbitalSurface(context, width, height, config.background)
      } else {
        paintParticles(context, width, height, points, {
          ...config, pointerX: pointerRef.current.x, pointerY: pointerRef.current.y,
        }, pixelRatio)
      }
    }

    const queue = () => {
      if (!frame) frame = window.requestAnimationFrame(draw)
    }
    drawRef.current = queue

    const readMotion = () => {
      reducedMotion.current = media.matches
      if (media.matches) {
        pointerRef.current = { x: 0, y: 0 }
        queue()
      }
    }

    const resize = () => {
      pixelRatio = Math.max(1, Math.min(window.devicePixelRatio || 1, 2))
      const pixelsWide = Math.round(canvas.clientWidth * pixelRatio)
      const pixelsHigh = Math.round(canvas.clientHeight * pixelRatio)
      if (canvas.width !== pixelsWide) canvas.width = pixelsWide
      if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh
      queue()
    }

    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    media.addEventListener('change', readMotion)
    readMotion()
    resize()

    return () => {
      observer.disconnect()
      media.removeEventListener('change', readMotion)
      window.cancelAnimationFrame(frame)
      drawRef.current = undefined
    }
  }, [points, preset.id, preset.tilt, solid, view])

  const updatePointer = (event: PointerEvent<HTMLCanvasElement>) => {
    if (event.pointerType === 'touch' || reducedMotion.current) return
    const box = event.currentTarget.getBoundingClientRect()
    pointerRef.current = { x: ((event.clientX - box.left) / box.width - 0.5) * 2, y: ((event.clientY - box.top) / box.height - 0.5) * 2 }
    drawRef.current?.()
  }

  const resetPointer = () => {
    pointerRef.current = { x: 0, y: 0 }
    drawRef.current?.()
  }

  return (
    <canvas ref={canvasRef} className="particle-canvas" role="img" aria-label={label}
      onPointerMove={interactive ? updatePointer : undefined} onPointerLeave={interactive ? resetPointer : undefined}>
      {label}
    </canvas>
  )
}
