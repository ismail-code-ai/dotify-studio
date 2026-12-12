import { current } from '../projects/local'
import type { Input } from '../export/scene'
import { ExportButton } from '../export/Button'
import { openMotion, type Capture } from '../motion/entry'
import { CreativeControls, CreativeStyles, LogoControls } from './CreativeControls'
import { defaultShape, defaultText } from '../engines/studioSources'
import { findCreative, type creativePresets } from '../presets/creative'
import {
  useImageTools,
  ImageInput,
  ImageProperties,
  ImagePreview,
  DisplaySwitch,
  ImageStyles,
} from './ImageTools'
import {
  ArrowLeft,
  ChevronDown,
  Circle,
  Crosshair,
  Expand,
  Focus,
  Grid2X2,
  Minus,
  Plus,
  RotateCcw,
  ScanLine,
  SlidersHorizontal,
  Square,
  X,
  Undo2,
  Redo2,
  SwatchBook,
} from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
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

import { InspectorResize } from './InspectorResize'
import { SheetHandle } from './SheetHandle'
import { useHistory } from '../hooks/useHistory'

const Motion = lazy(() => import('../motion/Motion'))
const ThreeStudio = lazy(() => import('./three/ThreeStudio'))

type Controls = Omit<View, 'scene' | 'pointerX' | 'pointerY'>
const sourceKinds = ['Images', 'Text', 'Shapes', 'Logos', 'Procedural sources'] as const
type SourceKind = (typeof sourceKinds)[number]

type MobilePanel = 'canvas' | 'sources' | 'styles' | 'properties'

function initialPreset() {
  const id = new URLSearchParams(window.location.search).get('preset')
  return isSceneId(id) ? getPreset(id) : defaultPreset
}

function RangeField({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (value: number) => void
}) {
  const style = { '--progress': ((value - min) / (max - min)) * 100 + '%' } as CSSProperties
  return (
    <div className="range-field">
      <span>
        <span>{label}</span>
        <input
          type="number"
          className="exact7"
          aria-label={label + ' value'}
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(e) => {
            const n = e.target.valueAsNumber
            if (Number.isFinite(n)) onChange(Math.max(min, Math.min(max, n)))
          }}
        />
      </span>
      <input
        type="range"
        aria-label={label}
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(event) => onChange(event.target.valueAsNumber)}
        style={style}
      />
    </div>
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
  const [motion, setMotion] = useState<{ source?: Capture } | null>(() =>
    new URLSearchParams(location.search).has('motion') ? {} : null,
  )
  const [loaded, setLoaded] = useState(!!motion)
  useEffect(() => {
    const open = (e: Event) => {
      setMotion({ source: (e as CustomEvent).detail })
      setLoaded(true)
    }
    window.addEventListener('dotify-motion', open)
    return () => window.removeEventListener('dotify-motion', open)
  }, [])
  const saved =
    current?.card.kind === 'Procedural'
      ? (current.data.editor as Extract<Input, { kind: 'Procedural' }>)
      : undefined
  const initial = saved?.preset ?? initialPreset()
  const [spatial, setSpatial] = useState(() => new URLSearchParams(location.search).get('space') === '3d')
  const [hasSpatial, setHasSpatial] = useState(spatial)
  const [reliefPixels, setReliefPixels] = useState<ImageData>()
  const threeReturn = useRef<HTMLButtonElement>(null)
  const enterSpatial = (pixels?: ImageData) => {
    setReliefPixels(pixels)
    setHasSpatial(true)
    setSpatial(true)
  }

  const [creative] = useState(() => findCreative(new URLSearchParams(window.location.search).get('creative')))
  const restoredSource =
    current?.card.kind === 'Planar'
      ? (current.data.editor as ReturnType<typeof useImageTools>['editor'])
      : undefined
  const [sourceKind, setSourceKind] = useState<SourceKind>(
    restoredSource?.value.generated
      ? restoredSource.value.generated.kind === 'text'
        ? 'Text'
        : 'Shapes'
      : restoredSource?.value.settings.logo
        ? 'Logos'
        : creative?.source.kind === 'text'
          ? 'Text'
          : creative
            ? 'Shapes'
            : 'Images',
  )
  const sceneHistory = useHistory({
    source: initial,
    count: initial.count,
    seed: initial.seed,
    view: saved?.view ?? ({ ...defaultView, tilt: initial.tilt } as Controls),
  })
  const { source, count, seed, view } = sceneHistory.value
  const [zoomLevel, setZoom] = useState(1)
  const [panel, setPanel] = useState<MobilePanel>('canvas')
  const [tallSheet, setTallSheet] = useState(false)
  const [inspectorWidth, setInspectorWidth] = useState(270)
  const nav = useRef<HTMLElement>(null)
  const tools = useImageTools(true, creative)
  const launch = useRef(tools)
  useEffect(() => {
    const name = new URLSearchParams(location.search).get('example')
    const examples = ['portrait', 'automotive', 'astronaut', 'architecture', 'organic', 'color']
    if (!name || !examples.includes(name) || current) return
    const timer = setTimeout(async () => {
      if (
        await launch.current.open(
          name === 'portrait'
            ? 'portrait.jpg'
            : name === 'astronaut'
              ? 'astronaut.png'
              : 'studies/' + name + '.svg',
        )
      )
        launch.current.apply(examples.indexOf(name) % 2 ? 'Retro Dither' : 'Soft Halftone')
    })
    return () => clearTimeout(timer)
  }, [])
  const image = !!(tools.generated || tools.source)
  const activeHistory = image ? tools : sceneHistory
  const generated = tools.generated
  const logo = !!tools.settings.logo && !generated
  const show = (next: MobilePanel) => {
    setPanel(next)
    setTallSheet(false)
  }
  const closeSheet = () => {
    const index = (
      image ? ['canvas', 'sources', 'styles', 'properties'] : ['canvas', 'sources', 'properties']
    ).indexOf(panel)
    show('canvas')
    nav.current?.querySelectorAll('button')[index]?.focus()
  }
  const handle = <SheetHandle expanded={tallSheet} onExpand={setTallSheet} onClose={closeSheet} />
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [expanded, setExpanded] = useState(false)

  const open = async (input: File | string) => {
    if (await tools.open(input, sourceKind === 'Logos')) {
      show('canvas')
      setZoom(1)
      window.scrollTo(0, 0)
    }
  }
  const selectSource = (kind: SourceKind) => {
    setSourceKind(kind)
    if (kind === 'Text' || kind === 'Shapes') {
      const description = kind === 'Text' ? defaultText : defaultShape
      if (generated?.kind !== description.kind)
        tools.compose(description, { spacing: 6, size: 86, transparent: false })
      show('properties')
      setZoom(1)
    } else if (kind === 'Images' || kind === 'Logos') {
      tools.showUploaded()
    } else {
      tools.remove()
      setZoom(1)
    }
  }
  const pickCreative = (preset: (typeof creativePresets)[number]) => {
    tools.compose(preset.source, preset.settings, preset.id)
    setSourceKind(preset.source.kind === 'text' ? 'Text' : 'Shapes')
    setZoom(1)
  }
  const visualStyles = generated ? (
    <CreativeStyles kind={generated.kind} selected={tools.look} onPick={pickCreative} />
  ) : (
    <ImageStyles tools={tools} />
  )
  const preset = { ...source, count, seed }
  const changeView = <K extends keyof Controls>(key: K, value: Controls[K]) =>
    sceneHistory.edit((current) => ({ ...current, view: { ...current.view, [key]: value } }), key)

  const setCount = (value: number) => sceneHistory.edit((current) => ({ ...current, count: value }), 'count')
  const setSeed = (value: number) => sceneHistory.edit((current) => ({ ...current, seed: value }), 'seed')

  const load = (item: Preset) => {
    tools.remove()
    sceneHistory.edit(() => ({
      source: item,
      count: item.count,
      seed: item.seed,
      view: { ...defaultView, tilt: item.tilt },
    }))
    setZoom(1)
  }
  const zoom = (delta: number) =>
    setZoom((current) => Math.min(2.5, Math.max(0.5, Math.round((current + delta) * 100) / 100)))

  useEffect(() => {
    const keyboard = (event: KeyboardEvent) => {
      if (
        spatial ||
        event.defaultPrevented ||
        (event.target as HTMLElement).matches('textarea,input:not([type=range]),[contenteditable=true]')
      )
        return
      if (event.key === 'Escape' && !expanded && panel !== 'canvas') {
        closeSheet()
        return
      }
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return
      const key = event.key.toLowerCase()
      if (key !== 'z' && key !== 'y') return
      event.preventDefault()
      if (key === 'y' || event.shiftKey) activeHistory.redo()
      else activeHistory.undo()
    }
    window.addEventListener('keydown', keyboard)
    return () => window.removeEventListener('keydown', keyboard)
  })

  useEffect(() => {
    const dialog = dialogRef.current
    if (expanded && dialog && !dialog.open) dialog.showModal()
  }, [expanded])

  return (
    <>
      <div
        className="studio"
        hidden={spatial}
        style={spatial ? { display: 'none' } : undefined}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault()
          const file = event.dataTransfer.files[0]
          if (file) void open(file)
        }}
      >
        {tools.error ? (
          <div className="image-message" role="alert">
            {tools.error} <button onClick={tools.dismiss}>Dismiss</button>
          </div>
        ) : (
          (tools.loading || tools.progress < 100) && (
            <div className="image-message" role="status">
              {tools.loading ? 'Decoding image…' : 'Processing ' + tools.progress + '%'}
            </div>
          )
        )}
        <header className="studio-header">
          <div className="studio-brand">
            <Brand />
            <span className="toolbar-divider" />
            <h1>Workspace</h1>
          </div>
          <div className="studio-actions">
            <a href="/" className="icon-button studio-home" title="Back to home" aria-label="Back to home">
              <ArrowLeft size={17} />
            </a>
            <ExportButton
              workspace={image ? 'Planar' : 'Procedural'}
              editor={image ? tools.editor : { kind: 'Procedural', preset, view }}
              key={image ? 'image' : 'form'}
              disabled={image && (tools.pending || !tools.result?.marks?.length)}
              getInput={() =>
                image
                  ? {
                      kind: 'Planar',
                      marks: tools.result!.marks!,
                      width: tools.result!.pixels.width,
                      height: tools.result!.pixels.height,
                      shape: tools.settings.shape,
                      background: tools.settings.background,
                      transparent: tools.settings.transparent,
                      metadata: {
                        settings: tools.settings,
                        generated: tools.generated,
                        preparation: tools.preparation,
                      },
                    }
                  : { kind: 'Procedural', preset, view }
              }
            />
            <ThemeButton {...props} />
            <button
              className="icon-button"
              aria-label="Undo"
              title="Undo"
              disabled={!activeHistory.canUndo}
              onClick={activeHistory.undo}
            >
              <Undo2 size={18} />
            </button>
            <button
              className="icon-button"
              aria-label="Redo"
              title="Redo"
              disabled={!activeHistory.canRedo}
              onClick={activeHistory.redo}
            >
              <Redo2 size={18} />
            </button>
            <button
              className="button secondary studio-reset"
              onClick={() => {
                if (image) {
                  tools.reset()
                  setZoom(1)
                } else load(source)
              }}
              aria-label="Reset"
              title="Reset the current study"
            >
              <RotateCcw size={15} /> <span>Reset</span>
            </button>
          </div>
        </header>

        <main
          style={{ '--inspector-width': inspectorWidth + 'px' } as CSSProperties}
          id={spatial ? undefined : 'main-content'}
          className="workspace"
          data-panel={panel}
          data-tall={tallSheet}
          data-image={!!image}
        >
          <aside
            className={'source-panel tool-panel ' + (panel === 'sources' ? 'mobile-visible' : '')}
            id="source-panel"
            aria-label="Sources"
          >
            {handle}
            <h2>Sources</h2>
            <button
              className="source-button"
              disabled={!!image && !tools.result}
              onClick={() => {
                if (image) return openMotion(tools.result?.pixels)
                const canvas = document.querySelector<HTMLCanvasElement>('.workspace canvas')
                const pixels = canvas?.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height)
                if (pixels) {
                  const data = pixels.data
                  for (let i = 0; i < data.length; i += 4) {
                    if (data[i] === data[0] && data[i + 1] === data[1] && data[i + 2] === data[2])
                      data[i + 3] = 0
                  }
                }
                openMotion(pixels)
              }}
            >
              Motion Studio ↗
            </button>
            <div className="source-kinds" role="group" aria-label="Source type">
              {sourceKinds.map((kind) => (
                <button key={kind} aria-pressed={sourceKind === kind} onClick={() => selectSource(kind)}>
                  {kind}
                </button>
              ))}
              <button ref={threeReturn} onClick={() => enterSpatial()}>
                3D
              </button>
            </div>
            {(sourceKind === 'Images' || sourceKind === 'Logos') && (
              <ImageInput tools={tools} open={open} logo={sourceKind === 'Logos'} />
            )}
            {tools.source && (
              <div className="image-input">
                <button
                  className="source-button"
                  onClick={() => enterSpatial(tools.result?.prepared ?? tools.source?.pixels)}
                >
                  Make 2.5D from source
                </button>
              </div>
            )}
            {generated && (sourceKind === 'Text' || sourceKind === 'Shapes') && (
              <>
                <div className="creative-source-title">Edit the source in Adjustments or choose a style.</div>
                {visualStyles}
              </>
            )}
            {(sourceKind === 'Procedural sources' || sourceKind === 'Images') && (
              <>
                <p className="panel-label">Procedural presets</p>
                <div className="source-list">
                  {presets.map((item) => {
                    const Icon = icons[item.id]
                    return (
                      <button
                        key={item.id}
                        className="source-button"
                        aria-pressed={!image && item.id === source.id}
                        onClick={() => load(item)}
                      >
                        <Icon size={17} /> <span>{item.name}</span>
                        <i />
                      </button>
                    )
                  })}
                </div>
              </>
            )}
            <a className="panel-link" href="/docs">
              Read the Studio guide <ChevronDown size={14} />
            </a>
          </aside>

          {image && (
            <aside
              className={`styles-panel tool-panel ${panel === 'styles' ? 'mobile-visible' : ''}`}
              id="styles-panel"
              aria-label="Styles"
            >
              {handle}
              <h2>Styles</h2>
              {visualStyles}
            </aside>
          )}

          <section
            className="editor-viewport creative-viewport"
            aria-label="Particle preview"
            aria-busy={image && tools.pending}
            data-empty={!!generated && !tools.source}
          >
            <div className="viewport-top">
              {image ? (
                <DisplaySwitch tools={tools} />
              ) : (
                <>
                  <span>
                    <i /> {source.name}
                  </span>
                  <span>CANVAS 2D</span>
                </>
              )}
            </div>
            <div className="editor-stage">
              <div className="editor-art">
                {image ? (
                  <ImagePreview tools={tools} zoom={zoomLevel} onZoom={setZoom} />
                ) : (
                  <ParticleCanvas
                    preset={preset}
                    view={{ ...view, zoom: zoomLevel }}
                    label={source.name + ' particle preview'}
                    interactive
                  />
                )}
              </div>
            </div>
            <div className="viewport-controls">
              <span className="viewport-count">
                {printCount.format(image ? (tools.result?.count ?? 0) : count)} points
              </span>
              <div className="zoom-controls" role="group" aria-label="Preview controls">
                <button
                  className="icon-button"
                  aria-label="Zoom out"
                  title="Zoom out"
                  onClick={() => zoom(-0.15)}
                  disabled={zoomLevel <= 0.5}
                >
                  <Minus size={16} />
                </button>
                <output aria-label="Zoom">{Math.round(zoomLevel * 100)}%</output>
                <button
                  className="icon-button"
                  aria-label="Zoom in"
                  title="Zoom in"
                  onClick={() => zoom(0.15)}
                  disabled={zoomLevel >= 2.5}
                >
                  <Plus size={16} />
                </button>
                <button
                  className="icon-button"
                  aria-label="Fit preview"
                  title="Fit preview"
                  onClick={() => setZoom(1)}
                >
                  <Focus size={17} />
                </button>
                <button
                  className="icon-button"
                  aria-label="Expand preview"
                  title="Expand preview"
                  onClick={() => setExpanded(true)}
                >
                  <Expand size={16} />
                </button>
              </div>
            </div>
          </section>

          <aside
            className={'properties-panel tool-panel ' + (panel === 'properties' ? 'mobile-visible' : '')}
            id="properties-panel"
            aria-label="Properties"
          >
            <InspectorResize width={inspectorWidth} setWidth={setInspectorWidth} />
            {handle}
            <h2>Adjustments</h2>
            {image ? (
              <ImageProperties tools={tools}>
                {generated && (
                  <CreativeControls
                    source={generated}
                    onChange={(description, key) => tools.compose(description, undefined, '', key)}
                  />
                )}
                {logo && <LogoControls settings={tools.settings} onChange={tools.edit} />}
              </ImageProperties>
            ) : (
              <>
                <div className="property-group">
                  <h3>Particle marks</h3>
                  <RangeField
                    label="Particle count"
                    value={count}
                    min={600}
                    max={maxParticles}
                    step={100}
                    onChange={setCount}
                  />
                  <RangeField
                    label="Size"
                    value={view.size}
                    min={0.4}
                    max={3}
                    step={0.01}
                    onChange={(value) => changeView('size', value)}
                  />
                  <RangeField
                    label="Opacity"
                    value={Math.round(view.opacity * 100)}
                    min={5}
                    max={100}
                    onChange={(value) => changeView('opacity', value / 100)}
                  />
                  <div className="shape-options segmented" role="group" aria-label="Particle shape">
                    {shapes.map(({ id, name, Icon }) => (
                      <button
                        key={id}
                        onClick={() => changeView('shape', id)}
                        aria-pressed={view.shape === id}
                      >
                        <Icon size={14} />
                        {name}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="property-group">
                  <h3>Appearance</h3>
                  <label className="color-row">
                    Foreground
                    <input
                      type="color"
                      value={view.tint}
                      onChange={(event) => changeView('tint', event.target.value)}
                    />
                  </label>
                  <label className="color-row">
                    Background
                    <input
                      type="color"
                      value={view.background}
                      onChange={(event) => changeView('background', event.target.value)}
                    />
                  </label>
                  <RangeField
                    label="Rotation"
                    value={view.rotation}
                    min={-180}
                    max={180}
                    onChange={(value) => changeView('rotation', value)}
                  />
                  <label className="seed-row">
                    Seed
                    <input
                      type="number"
                      min={0}
                      max={4294967295}
                      step={1}
                      value={seed}
                      onChange={(event) =>
                        setSeed(
                          Math.min(4294967295, Math.max(0, Math.trunc(event.target.valueAsNumber || 0))),
                        )
                      }
                    />
                  </label>
                </div>
              </>
            )}
          </aside>
        </main>
        <nav ref={nav} className="mobile-tools" aria-label="Studio tools">
          <button aria-pressed={panel === 'canvas'} onClick={() => show('canvas')}>
            <Crosshair size={18} /> Canvas
          </button>
          <button
            aria-pressed={panel === 'sources'}
            aria-controls="source-panel"
            onClick={() => show(panel === 'sources' ? 'canvas' : 'sources')}
          >
            <Grid2X2 size={18} /> Sources
          </button>
          {image && (
            <button
              aria-pressed={panel === 'styles'}
              aria-controls="styles-panel"
              onClick={() => show(panel === 'styles' ? 'canvas' : 'styles')}
            >
              <SwatchBook size={18} /> Styles
            </button>
          )}
          <button
            aria-pressed={panel === 'properties'}
            aria-controls="properties-panel"
            onClick={() => show(panel === 'properties' ? 'canvas' : 'properties')}
          >
            <SlidersHorizontal size={18} /> Adjustments
          </button>
        </nav>
        <dialog
          className="preview-dialog"
          ref={dialogRef}
          onClose={() => setExpanded(false)}
          aria-label="Expanded particle preview"
        >
          <div className="dialog-toolbar">
            {image ? <DisplaySwitch tools={tools} /> : <span>{source.name}</span>}
            <form method="dialog">
              <button className="icon-button" aria-label="Close preview" autoFocus>
                <X size={19} />
              </button>
            </form>
          </div>
          {expanded && (
            <div className="dialog-art">
              {image ? (
                <ImagePreview tools={tools} zoom={zoomLevel} onZoom={setZoom} />
              ) : (
                <ParticleCanvas
                  preset={preset}
                  view={{ ...view, zoom: zoomLevel }}
                  label="Expanded particle artwork"
                  interactive
                />
              )}
            </div>
          )}
        </dialog>
      </div>
      {loaded && (
        <Suspense fallback={null}>
          <Motion {...props} request={motion} close={() => setMotion(null)} />
        </Suspense>
      )}
      {hasSpatial && (
        <Suspense
          fallback={
            <main id="main-content" className="route-loading">
              Opening the 3D workspace…
            </main>
          }
        >
          <ThreeStudio
            {...props}
            active={spatial}
            sourcePixels={reliefPixels}
            onBack={() => {
              setSpatial(false)
              requestAnimationFrame(() => threeReturn.current?.focus())
            }}
          />
        </Suspense>
      )}
    </>
  )
}
