import { useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { cropFrame, type MaskPoint, type Preparation } from '../engines/preparation'

type Point = { x: number; y: number }
const center = { x: 0, y: 0 }
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

export function useCanvasGestures(
  zoom: number,
  onZoom: ((value: number) => void) | undefined,
  tools: {
    masking: boolean
    source?: { pixels: ImageData }
    preparation: Preparation
    editPreparation: (patch: Partial<Preparation>) => void
  },
) {
  const [position, setPosition] = useState(center)
  const pointers = useRef(new Map<number, Point>())
  const stroke = useRef<MaskPoint[]>([])
  const tap = useRef({ time: 0, point: center })
  const moved = useRef(false)
  const start = useRef(center)
  const pinch = useRef({ distance: 0, zoom: 1 })
  const [previousZoom, setPreviousZoom] = useState(zoom)
  if (zoom !== previousZoom) {
    setPreviousZoom(zoom)
    if (zoom <= 1) setPosition(center)
  }

  function sample(event: PointerEvent<HTMLDivElement>) {
    const image = tools.source?.pixels
    const frame = event.currentTarget.querySelector('.image-frame')?.getBoundingClientRect()
    if (!image || !frame?.width || !frame.height) return
    const x = (event.clientX - frame.left) / frame.width
    const y = (event.clientY - frame.top) / frame.height
    if (x < 0 || x > 1 || y < 0 || y > 1) return
    const crop = cropFrame(image, tools.preparation)
    const [sx, sy] = crop.originalPoint(x * (crop.width - 1), y * (crop.height - 1))
    const mark = { x: sx / image.width, y: sy / image.height, radius: 0.035 }
    const last = stroke.current.at(-1)
    const steps = last ? Math.ceil(distance(last, mark) / 0.018) : 1
    for (let i = 1; i <= steps && stroke.current.length < 1024; i++) {
      const t = i / steps
      stroke.current.push(
        last ? { ...mark, x: last.x + t * (mark.x - last.x), y: last.y + t * (mark.y - last.y) } : mark,
      )
    }
  }

  return {
    position,
    gesture: {
      onPointerDown(event: PointerEvent<HTMLDivElement>) {
        if (!onZoom || (event.target as HTMLElement).closest('input') || event.button !== 0) return
        if (event.pointerType === 'mouse' && !tools.masking && zoom <= 1) return
        if (pointers.current.size >= 2 || (tools.masking && pointers.current.size)) return
        event.currentTarget.setPointerCapture(event.pointerId)
        const point = { x: event.clientX, y: event.clientY }
        pointers.current.set(event.pointerId, point)
        const [a, b] = [...pointers.current.values()]
        if (a && b) {
          moved.current = true
          pinch.current = { distance: distance(a, b), zoom }
        } else {
          start.current = point
          moved.current = false
        }
        if (tools.masking) sample(event)
      },
      onPointerMove(event: PointerEvent<HTMLDivElement>) {
        const previous = pointers.current.get(event.pointerId)
        if (!previous || !onZoom) return
        const point = { x: event.clientX, y: event.clientY }
        pointers.current.set(event.pointerId, point)
        if (distance(point, start.current) > 8) moved.current = true
        if (tools.masking) {
          sample(event)
          return
        }
        const [a, b] = [...pointers.current.values()]
        if (a && b) {
          onZoom(
            Math.min(
              2.5,
              Math.max(1, (pinch.current.zoom * distance(a, b)) / Math.max(1, pinch.current.distance)),
            ),
          )
        } else if (zoom > 1 && moved.current) {
          const frame = event.currentTarget.querySelector('.image-frame') as HTMLElement | null
          if (!frame) return
          const maxX = Math.max(0, (frame.offsetWidth * zoom) / 2 - 24)
          const maxY = Math.max(0, (frame.offsetHeight * zoom) / 2 - 24)
          setPosition((current) => ({
            x: Math.max(-maxX, Math.min(maxX, current.x + point.x - previous.x)),
            y: Math.max(-maxY, Math.min(maxY, current.y + point.y - previous.y)),
          }))
        }
      },
      onPointerUp(event: PointerEvent<HTMLDivElement>) {
        if (!pointers.current.delete(event.pointerId)) return
        if (tools.masking && stroke.current.length) {
          tools.editPreparation({ mask: [...tools.preparation.mask, ...stroke.current].slice(0, 4096) })
          stroke.current = []
          return
        }
        if (event.pointerType !== 'touch' || moved.current || pointers.current.size) return
        const time = performance.now()
        const point = { x: event.clientX, y: event.clientY }
        if (time - tap.current.time < 320 && distance(point, tap.current.point) < 28) {
          setPosition(center)
          onZoom?.(1)
          tap.current = { time: 0, point }
        } else tap.current = { time, point }
      },
      onPointerCancel(event: PointerEvent<HTMLDivElement>) {
        pointers.current.delete(event.pointerId)
        stroke.current = []
        moved.current = true
      },
      onLostPointerCapture(event: PointerEvent<HTMLDivElement>) {
        pointers.current.delete(event.pointerId)
        stroke.current = []
      },
    },
  }
}
