import { translate, Language } from '../locale'
import { lazy, Suspense, useState, useEffect } from 'react'
import { current, recovery } from '../projects/local'
import { Download, Save, PanelLeft, FolderOpen } from 'lucide-react'
import { createPortal } from 'react-dom'
import type { Input } from './scene'
const Dialog = lazy(() => import('./Dialog'))
export function ExportButton({
  disabled,
  getInput,
  editor,
  workspace,
}: {
  workspace: string
  editor?: unknown
  disabled: boolean
  getInput: () => Input
}) {
  const [input, set] = useState<Input>()
  const [card, update] = useState(current?.card.kind === workspace ? current.card : undefined)
  const [hidden, hide] = useState(false)
  const [notice, show] = useState('')
  const [saving, busy] = useState(false)
  useEffect(() => {
    if (!notice) return
    const id = setTimeout(() => show(''), 2200)
    return () => clearTimeout(id)
  }, [notice])
  async function save() {
    const name = prompt(translate('Project name'), card?.name || translate('Untitled'))?.trim()
    if (!name) return
    busy(true)
    try {
      const input = getInput()
      update(
        await (
          await import('../projects/save')
        ).store(
          name,
          input,
          typeof editor === 'function' ? editor() : editor,
          card?.name === name ? card.id : undefined,
        ),
      )
      show(name)
    } catch {
      alert(translate(recovery))
    } finally {
      busy(false)
    }
  }
  return (
    <>
      {workspace !== 'Motion' && (
        <button
          className="icon-button fold-source"
          aria-label="Toggle sources"
          aria-pressed={hidden}
          onClick={() => hide(!hidden)}
        >
          <PanelLeft size={17} />
        </button>
      )}
      <a className="icon-button shelf-link" href="/projects" aria-label="Projects">
        <FolderOpen size={17} />
      </a>
      <button
        className="save7"
        disabled={disabled || saving}
        title={card?.name || 'Save project'}
        aria-label="Save project"
        onClick={save}
      >
        <Save size={16} />
        <span>{saving ? '…' : card ? <b translate="no">{card.name}</b> : 'Save'}</span>
      </button>
      {notice && (
        <div role="status" className="saved7">
          Saved · <b translate="no">{notice}</b> <a href="/projects">Projects ↗</a>
        </div>
      )}
      <Language />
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
