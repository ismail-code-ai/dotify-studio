import { useRef } from 'react'

export function SheetHandle({
  expanded,
  onExpand,
  onClose,
}: {
  expanded: boolean
  onExpand: (value: boolean) => void
  onClose: () => void
}) {
  const start = useRef<number | null>(null)
  const dragged = useRef(false)
  return (
    <div className="sheet-top">
      <button
        className="sheet-handle"
        aria-label={expanded ? 'Half expand panel' : 'Expand panel'}
        aria-expanded={expanded}
        onClick={() => {
          if (!dragged.current) onExpand(!expanded)
          dragged.current = false
        }}
        onPointerDown={(e) => {
          start.current = e.clientY
          dragged.current = false
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerCancel={() => {
          start.current = null
          dragged.current = false
        }}
        onPointerUp={(e) => {
          if (start.current === null) return
          const delta = e.clientY - start.current
          start.current = null
          if (Math.abs(delta) < 24) return
          dragged.current = true
          if (delta < 0) onExpand(true)
          else if (expanded) onExpand(false)
          else onClose()
        }}
      >
        <span />
      </button>
      <button className="sheet-close" onClick={onClose}>
        Close panel
      </button>
    </div>
  )
}
