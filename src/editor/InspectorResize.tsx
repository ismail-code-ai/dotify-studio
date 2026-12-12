import { useRef } from 'react'

const min = 225
const max = 380

export function InspectorResize({ width, setWidth }: { width: number; setWidth: (value: number) => void }) {
  const origin = useRef<{ x: number; width: number } | null>(null)
  const adjust = (next: number) => setWidth(Math.max(min, Math.min(max, Math.round(next))))
  return (
    <div
      className="inspector-resize"
      role="separator"
      aria-label="Resize adjustments inspector"
      aria-orientation="vertical"
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={width}
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
        event.preventDefault()
        adjust(width + (event.key === 'ArrowLeft' ? 12 : -12) * (document.dir === 'rtl' ? -1 : 1))
      }}
      onPointerDown={(event) => {
        if (event.button !== 0) return
        event.currentTarget.setPointerCapture(event.pointerId)
        origin.current = { x: event.clientX, width }
      }}
      onPointerMove={(event) => {
        if (origin.current)
          adjust(
            origin.current.width + (origin.current.x - event.clientX) * (document.dir === 'rtl' ? -1 : 1),
          )
      }}
      onLostPointerCapture={() => {
        origin.current = null
      }}
      onPointerCancel={() => {
        origin.current = null
      }}
    />
  )
}
