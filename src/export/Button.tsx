import { lazy, Suspense, useState } from 'react'
import { Download } from 'lucide-react'
import { createPortal } from 'react-dom'
import type { Input } from './scene'
const Dialog = lazy(() => import('./Dialog'))
export function ExportButton({ disabled, getInput }: { disabled: boolean; getInput: () => Input }) {
  const [input, set] = useState<Input>()
  return (
    <>
      <button
        className="export-open"
        aria-label="Export"
        title="Export"
        disabled={disabled}
        onClick={() => set(getInput())}
      >
        <Download size={16} />
        <span>Export</span>
      </button>
      {input &&
        createPortal(
          <Suspense fallback={<div className="image-message">Preparing export…</div>}>
            <Dialog input={input} close={() => set(undefined)} />
          </Suspense>,
          document.body,
        )}
    </>
  )
}
