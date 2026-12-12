import { useImageTools, ImageInput, ImageProperties, ImagePreview, DisplaySwitch } from './ImageTools'
import { ArrowLeft, ChevronDown, Circle, Crosshair, Expand, Focus, Grid2X2, Minus, Plus, RotateCcw, ScanLine, SlidersHorizontal, Square, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Brand } from '../components/Brand'
import { ThemeButton } from '../components/Chrome'
import type { ThemeProps } from '../components/Chrome'
import { ParticleCanvas } from '../components/ParticleCanvas'
import { isSceneId, maxParticles } from '../engines/procedural'
import { defaultView } from '../particles/render'
import type { View } from '../particles/render'
import { defaultPreset, getPreset, presets } from '../presets/procedural'
import type { Preset } from '../presets/procedural'

type Controls = Omit<View, 'scene' | 'pointerX' | 'pointerY'>
type MobilePanel = 'canvas' | 'sources' | 'properties'

function initialPreset() {
  const id = new URLSearchParams(window.location.search).get('preset')
  return isSceneId(id) ? getPreset(id) : defaultPreset
}

function RangeField({ label, value, min, max, step = 1, onChange }: {
  label: string; value: number; min: number; max: number; step?: number; onChange: (value: number) => void
}) {
  const style = { '--progress': ((value - min) / (max - min) * 100) + '%' } as CSSProperties
  return (
    <label className="range-field">
      <span><span>{label}</span><output>{value}</output></span>
      <input type="range" aria-label={label} value={value} min={min} max={max} step={step} onChange={event => onChange(event.target.valueAsNumber)} style={style} />
    </label>
  )
}

const shapes = [
  { id: 'circle', name: 'Circle', Icon: Circle },
  { id: 'square', name: 'Square', Icon: Square },
  { id: 'cross', name: 'Cross', Icon: Plus },
] as const

const icons = { orbit: Circle, helix: ScanLine, wave: Grid2X2 }
const printCount = new Intl.NumberFormat('en-US')

export default function Studio(props: ThemeProps) {
  const [source, setSource] = useState(initialPreset)
  const [count, setCount] = useState(source.count)
  const [seed, setSeed] = useState(source.seed)
  const [view, setView] = useState<Controls>({ ...defaultView, tilt: source.tilt })
  const [panel, setPanel] = useState<MobilePanel>('canvas')
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [expanded, setExpanded] = useState(false)

  const tools = useImageTools()
  const image = tools.source
  const open = async (input:File|string) => {
    if(await tools.open(input)) {
      setPanel('canvas')
      changeView('zoom',1)
      window.scrollTo(0,0)
    }
  }
  const preset = { ...source, count, seed }
  const changeView = <K extends keyof Controls>(key: K, value: Controls[K]) =>
    setView(current => ({ ...current, [key]: value }))

  const load = (item: Preset) => {
    tools.remove()
    setSource(item)
    setCount(item.count)
    setSeed(item.seed)
    setView({ ...defaultView, tilt: item.tilt })
  }

  const zoom = (delta: number) =>
    setView(current => ({ ...current, zoom: Math.min(2.5, Math.max(0.5, Math.round((current.zoom + delta) * 100) / 100)) }))

  useEffect(() => {
    const dialog = dialogRef.current
    if (expanded && dialog && !dialog.open) dialog.showModal()
  }, [expanded])

  return (
    <div className="studio" onDragOver={event=>event.preventDefault()} onDrop={event=>{
      event.preventDefault()
      const file=event.dataTransfer.files[0]
      if(file) void open(file)
    }}>
      {tools.error ? <div className="image-message" role="alert">{tools.error} <button onClick={tools.dismiss}>Dismiss</button></div>
        : (tools.loading || tools.progress<100) && <div className="image-message" role="status">{tools.loading?'Decoding image…':'Processing '+tools.progress+'%'}</div>}
      <header className="studio-header">
        <div className="studio-brand"><Brand /><span className="toolbar-divider" /><h1>Workspace</h1></div>
        <div className="studio-actions">
          <a href="/" className="icon-button studio-home" title="Back to home" aria-label="Back to home"><ArrowLeft size={17} /></a>
          <ThemeButton {...props} />
          <button className="button secondary studio-reset" onClick={() => { if(image) { tools.reset(); changeView("zoom",1) } else load(source) }} title="Reset the current study">
            <RotateCcw size={15} /> <span>Reset</span>
          </button>
        </div>
      </header>

      <main id="main-content" className="workspace" data-panel={panel}>
        <aside className={'source-panel tool-panel ' + (panel === 'sources' ? 'mobile-visible' : '')} id="source-panel" aria-label="Sources">
          <h2>Sources</h2>
          <ImageInput tools={tools} open={open}/>
          <p className="panel-label">Procedural presets</p>
          <div className="source-list">
            {presets.map(item => {
              const Icon = icons[item.id]
              return (
                <button key={item.id} className="source-button" aria-pressed={!image && item.id === source.id} onClick={() => load(item)}>
                  <Icon size={17} /> <span>{item.name}</span><i />
                </button>
              )
            })}
          </div>
          <a className="panel-link" href="/docs">Read the Studio guide <ChevronDown size={14} /></a>
        </aside>

        <section className="editor-viewport" aria-label="Particle preview">
          <div className="viewport-top">
            {image ? <DisplaySwitch tools={tools}/> : <><span><i /> {source.name}</span>
            <span>CANVAS 2D</span></>}
          </div>
          <div className="editor-stage">
            <div className="editor-art">
              {image ? <ImagePreview tools={tools} zoom={view.zoom}/> : <ParticleCanvas preset={preset} view={view} label={source.name + ' particle preview'} interactive />}
            </div>
          </div>
          <div className="viewport-controls">
            <span className="viewport-count">{printCount.format(image ? tools.result?.count ?? 0 : count)} points</span>
            <div className="zoom-controls" role="group" aria-label="Preview controls">
              <button className="icon-button" aria-label="Zoom out" title="Zoom out" onClick={() => zoom(-0.15)} disabled={view.zoom <= 0.5}><Minus size={16} /></button>
              <output aria-label="Zoom">{Math.round(view.zoom * 100)}%</output>
              <button className="icon-button" aria-label="Zoom in" title="Zoom in" onClick={() => zoom(0.15)} disabled={view.zoom >= 2.5}><Plus size={16} /></button>
              <button className="icon-button" aria-label="Fit preview" title="Fit preview" onClick={() => changeView('zoom', 1)}><Focus size={17} /></button>
              <button className="icon-button" aria-label="Expand preview" title="Expand preview" onClick={() => setExpanded(true)}><Expand size={16} /></button>
            </div>
          </div>
        </section>

        <aside className={'properties-panel tool-panel ' + (panel === 'properties' ? 'mobile-visible' : '')} id="properties-panel" aria-label="Properties">
          <h2>Properties</h2>
          {image ? <ImageProperties tools={tools}/> : <>
          <div className="property-group">
            <h3>Particle marks</h3>
            <RangeField label="Particle count" value={count} min={600} max={maxParticles} step={100} onChange={setCount} />
            <RangeField label="Size" value={view.size} min={0.4} max={3} step={0.01} onChange={value => changeView('size', value)} />
            <RangeField label="Opacity" value={Math.round(view.opacity * 100)} min={5} max={100} onChange={value => changeView('opacity', value / 100)} />
            <div className="shape-options segmented" role="group" aria-label="Particle shape">
              {shapes.map(({ id, name, Icon }) => (
                <button key={id} onClick={() => changeView('shape', id)} aria-pressed={view.shape === id}><Icon size={14} />{name}</button>
              ))}
            </div>
          </div>
          <div className="property-group">
            <h3>Appearance</h3>
            <label className="color-row">Foreground<input type="color" value={view.tint} onChange={event => changeView('tint', event.target.value)} /></label>
            <label className="color-row">Background<input type="color" value={view.background} onChange={event => changeView('background', event.target.value)} /></label>
            <RangeField label="Rotation" value={view.rotation} min={-180} max={180} onChange={value => changeView('rotation', value)} />
            <label className="seed-row">Seed<input type="number" min={0} max={4294967295} step={1} value={seed}
              onChange={event => setSeed(Math.min(4294967295, Math.max(0, Math.trunc(event.target.valueAsNumber || 0))))} /></label>
          </div>
          </>}
        </aside>
      </main>
      <nav className="mobile-tools" aria-label="Studio tools">
        <button aria-pressed={panel === 'canvas'} onClick={() => setPanel('canvas')}><Crosshair size={18} /> Canvas</button>
        <button aria-pressed={panel === 'sources'} aria-controls="source-panel" onClick={() => setPanel(current => current === 'sources' ? 'canvas' : 'sources')}><Grid2X2 size={18} /> Sources</button>
        <button aria-pressed={panel === 'properties'} aria-controls="properties-panel" onClick={() => setPanel(current => current === 'properties' ? 'canvas' : 'properties')}><SlidersHorizontal size={18} /> Properties</button>
      </nav>
      <dialog className="preview-dialog" ref={dialogRef} onClose={() => setExpanded(false)} aria-label="Expanded particle preview">
        <div className="dialog-toolbar">
          {image ? <DisplaySwitch tools={tools}/> : <span>{source.name}</span>}
          <form method="dialog"><button className="icon-button" aria-label="Close preview" autoFocus><X size={19} /></button></form>
        </div>
        {expanded && <div className="dialog-art">{image ? <ImagePreview tools={tools} zoom={view.zoom}/> : <ParticleCanvas preset={preset} view={view} label="Expanded particle artwork" interactive />}</div>}
      </dialog>
    </div>
  )
}
