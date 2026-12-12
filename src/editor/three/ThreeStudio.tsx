import { Sections } from '../Sections'
import { forms, surface } from '../../art/surfaces'
import { current as opened } from '../../projects/local'
import { InspectorResize } from '../InspectorResize'
import { ExportButton } from '../../export/Button'
import { openMotion } from '../../motion/entry'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  Crosshair,
  Expand,
  Focus,
  Grid2X2,
  Minus,
  Plus,
  Redo2,
  RotateCcw,
  SlidersHorizontal,
  SwatchBook,
  Undo2,
  X,
} from 'lucide-react'
import { Brand } from '../../components/Brand'
import { ThemeButton, type ThemeProps } from '../../components/Chrome'
import { useHistory } from '../../hooks/useHistory'
import { SheetHandle } from '../SheetHandle'
import { cameraPresets, type CameraPreset } from '../../three/camera'
import { defaultGeometry, geometryCatalog } from '../../three/catalog'
import { samples3D, spatialPresets, type SpatialPreset } from '../../three/presets'
import {
  appearanceDefaults,
  samplingDefaults,
  colorModes,
  marks3D,
  methods,
  limits,
  geometryLimits,
  type Appearance,
  type Cloud,
  type GeometryInput,
  type Model,
  type PreviewMode,
  type Quality,
  type Relief,
  type Sampling,
} from '../../three/types'
import { ViewportEngine, type Metrics } from '../../three/ViewportEngine'
import './threeStudio.css'

type InputMode = 'Procedural' | 'Imported model' | '2.5D relief'
type Panel = 'canvas' | 'sources' | 'styles' | 'properties'
type ReliefControls = Omit<Relief, 'pixels'>
const reliefDefaults: ReliefControls = {
  kind: 'Extrusion',
  depth: 38,
  thickness: 41,
  invert: false,
  layers: 5,
  spacing: 14,
  front: 72,
  back: 28,
  edge: 65,
}
const qualityOptions = ['Auto', 'Mobile Eco', 'Mobile Balanced', 'Desktop High', 'Desktop Ultra'] as const
const viewOptions = ['Particles', 'Original', 'Wireframe', 'Compare', 'Transparent'] as const
const defaults = {
  geometry: defaultGeometry('sphere'),
  sampling: samplingDefaults,
  appearance: appearanceDefaults,
  relief: reliefDefaults,
  source: 'Procedural' as InputMode,
  view: 'Particles' as PreviewMode,
  quality: 'Auto' as Quality,
  camera: 'Perspective',
  grid: true,
  axes: false,
  damping: true,
  rotation: [0, 0, 0],
  scale: 100,
  mesh: 'all',
  preset: 'chrome',
}
const print = new Intl.NumberFormat('en-US')

function Select({
  label,
  value,
  items,
  onChange,
}: {
  label: string
  value: string
  items: readonly string[]
  onChange: (v: string) => void
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {items.map((item) => (
          <option key={item}>{item}</option>
        ))}
      </select>
    </label>
  )
}
function Range({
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
  onChange: (v: number) => void
}) {
  return (
    <div className="three-range">
      <span>
        {label}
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
        min={min}
        max={max}
        step={step}
        aria-label={label}
        value={value}
        onChange={(e) => onChange(+e.target.value)}
      />
    </div>
  )
}
function Toggle({
  label,
  value,
  onChange,
}: {
  label: string
  value: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <label className="three-toggle">
      {label}
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />
    </label>
  )
}
function Group({ title, children, open = false }: { title: string; children: ReactNode; open?: boolean }) {
  return (
    <details data-section={title} className="three-group inspector-group" open={open}>
      <summary>{title}</summary>
      <div>{children}</div>
    </details>
  )
}
type Result = { cloud?: Cloud; model?: Model; elapsed?: number; error?: string }
export default function ThreeStudio({
  active,
  onBack,
  sourcePixels,
  ...theme
}: ThemeProps & { active: boolean; onBack: () => void; sourcePixels?: ImageData }) {
  const saved =
    opened?.card.kind === 'Spatial'
      ? (opened.data.editor as {
          state: typeof defaults
          model?: Model
          pixels?: ImageData
          pose?: ReturnType<ViewportEngine['pose']>
        })
      : undefined
  const pose = useRef(saved?.pose)
  const [inspector, resize] = useState(290)
  const history = useHistory(saved?.state ?? defaults)
  const state = history.value
  const edit = <K extends keyof typeof defaults>(key: K, value: (typeof defaults)[K], group?: string) =>
    history.edit((current) => ({ ...current, [key]: value }), group)
  const sampling = (change: Partial<Sampling>, group?: string) =>
    history.edit((current) => ({ ...current, sampling: { ...current.sampling, ...change } }), group)
  const appearance = (change: Partial<Appearance>, group?: string) =>
    history.edit((current) => ({ ...current, appearance: { ...current.appearance, ...change } }), group)
  const relief = (change: Partial<ReliefControls>, group?: string) =>
    history.edit((current) => ({ ...current, relief: { ...current.relief, ...change } }), group)
  const [model, setModel] = useState<Model | undefined>(saved?.model)
  const [pixels, setPixels] = useState<ImageData | undefined>(saved?.pixels)
  const [output, setOutput] = useState<Result>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(true)
  const [importing, setImporting] = useState(false)
  const [importMs, setImportMs] = useState(0)
  const [note, setNote] = useState('')
  const [backend, setBackend] = useState('Starting preview')
  const [metrics, setMetrics] = useState<Metrics>()
  const [throttled, setThrottled] = useState(false)
  const [panel, setPanel] = useState<Panel>('canvas')
  const [tall, setTall] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [compact, setCompact] = useState(() => matchMedia('(max-width: 820px)').matches)
  const host = useRef<HTMLDivElement>(null)
  const viewport = useRef<ViewportEngine>(null)
  const file = useRef<HTMLInputElement>(null)
  const expander = useRef<HTMLButtonElement>(null)
  const closer = useRef<HTMLButtonElement>(null)
  const nav = useRef<HTMLElement>(null)
  const importTask = useRef<Worker>(null)
  const loaderId = useRef(0)
  const geometryCache = useRef<{ input: GeometryInput; model: Model } | undefined>(undefined)
  const selectedModel = useMemo(
    () =>
      model && state.mesh !== 'all'
        ? { ...model, parts: model.parts.filter((_, index) => String(index) === state.mesh) }
        : model,
    [model, state.mesh],
  )
  const profile =
    state.quality === 'Auto'
      ? compact
        ? throttled
          ? 'Mobile Eco'
          : 'Mobile Balanced'
        : throttled
          ? 'Mobile Balanced'
          : 'Desktop High'
      : state.quality
  const cap = Math.min(limits[profile].count, backend.startsWith('Canvas') ? 25000 : 500000)
  const currentSource = state.source
  const currentGeometry = state.geometry
  const currentSampling = state.sampling
  const currentRelief = state.relief
  const requestCount = Math.min(currentSampling.count, cap)
  const modelForPreview =
    currentSource === 'Imported model'
      ? selectedModel
      : currentSource === 'Procedural'
        ? output?.model
        : undefined
  const meshStats = modelForPreview?.parts.reduce(
    (sum, p) => ({
      vertices: sum.vertices + p.positions.length / 3,
      triangles: sum.triangles + p.triangles.length / 3,
    }),
    { vertices: 0, triangles: 0 },
  )
  const show = (next: Panel) => {
    setPanel(next)
    setTall(false)
  }
  const closeSheet = () => {
    const index = ['canvas', 'sources', 'styles', 'properties'].indexOf(panel)
    show('canvas')
    nav.current?.querySelectorAll('button')[index]?.focus()
  }
  const handle = <SheetHandle expanded={tall} onExpand={setTall} onClose={closeSheet} />

  useEffect(() => {
    const match = matchMedia('(max-width: 820px)')
    const update = () => setCompact(match.matches)
    match.addEventListener('change', update)
    return () => match.removeEventListener('change', update)
  }, [])
  useEffect(() => {
    const instance = new ViewportEngine(host.current!, setBackend, setMetrics)
    viewport.current = instance
    return () => {
      instance.dispose()
      viewport.current = null
      importTask.current?.terminate()
    }
  }, [])
  useEffect(() => {
    viewport.current?.enabled(active)
  }, [active])
  const limitedFrameRate = Boolean(
    metrics && metrics.backend !== 'Canvas 2D' && metrics.fps > 0 && metrics.fps < 26,
  )
  useEffect(() => {
    if (!active || state.quality !== 'Auto' || throttled || !limitedFrameRate) return
    const timer = setTimeout(() => setThrottled(true), 240)
    return () => clearTimeout(timer)
  }, [active, limitedFrameRate, state.quality, throttled])

  useEffect(() => {
    if (
      !active ||
      (currentSource === 'Imported model' && !selectedModel) ||
      (currentSource === '2.5D relief' && !pixels)
    )
      return
    let worker: Worker | undefined
    let live = true
    const timer = setTimeout(() => {
      setError('')
      setBusy(true)
      try {
        worker = new Worker(new URL('../../three/worker.ts', import.meta.url), { type: 'module' })
        const complete = (result: Result) => {
          if (!live) return
          worker?.terminate()
          setBusy(false)
          if (result.error) {
            setError(result.error)
            return
          }
          if (result.model) geometryCache.current = { input: currentGeometry, model: result.model }
          setOutput({
            ...result,
            model: currentSource === 'Procedural' ? geometryCache.current?.model : undefined,
          })
        }
        worker.onerror = () =>
          complete({
            error: 'The particle worker could not complete. Try a smaller source or quality setting.',
          })
        worker.onmessage = ({ data }: MessageEvent<Result>) => complete(data)
        worker.onmessageerror = () => complete({ error: 'Could not read the worker result.' })
        const cached =
          geometryCache.current?.input === currentGeometry ? geometryCache.current.model : undefined
        worker.postMessage({
          type: 'sample',
          geometry: currentSource === 'Procedural' ? currentGeometry : undefined,
          model:
            currentSource === 'Imported model'
              ? selectedModel
              : currentSource === 'Procedural'
                ? cached
                : undefined,
          relief: currentSource === '2.5D relief' && pixels ? { ...currentRelief, pixels } : undefined,
          sampling: { ...currentSampling, count: requestCount },
        })
      } catch {
        setBusy(false)
        setError('The particle worker could not start.')
      }
    }, 90)
    return () => {
      live = false
      clearTimeout(timer)
      worker?.terminate()
    }
  }, [
    active,
    currentSource,
    selectedModel,
    pixels,
    currentGeometry,
    currentSampling,
    currentRelief,
    requestCount,
  ])
  useEffect(() => {
    viewport.current?.setCloud(output?.cloud, modelForPreview)
    if (output?.cloud && pose.current && viewport.current) {
      viewport.current.restorePose(pose.current)
      pose.current = undefined
    }
  }, [output, modelForPreview])
  useEffect(() => {
    viewport.current?.setView(
      state.appearance,
      state.view,
      state.camera === 'Orthographic',
      state.grid,
      state.axes,
      limits[profile].dpr,
      state.rotation,
      state.scale / 100,
      state.damping,
    )
  }, [
    state.appearance,
    state.view,
    state.camera,
    state.grid,
    state.axes,
    profile,
    state.rotation,
    state.scale,
    state.damping,
  ])
  useEffect(() => {
    if (expanded) closer.current?.focus()
  }, [expanded])

  const loadFile = async (input: File | string) => {
    importTask.current?.terminate()
    const request = ++loaderId.current
    setImporting(true)
    setError('')
    try {
      let selected: File
      if (typeof input === 'string') {
        const response = await fetch('/models/' + input)
        if (!response.ok) throw Error('Bundled model is unavailable.')
        selected = new File([await response.blob()], input)
      } else selected = input
      if (selected.size === 0 || selected.size > geometryLimits.bytes)
        throw Error('Choose a nonempty model up to 12 MiB.')
      const buffer = await selected.arrayBuffer()
      if (request !== loaderId.current) return
      const worker = new Worker(new URL('../../three/worker.ts', import.meta.url), { type: 'module' })
      importTask.current = worker
      const complete = (result: Result) => {
        worker.terminate()
        if (request !== loaderId.current) return
        importTask.current = null
        setImporting(false)
        if (!result.model) {
          setError(result.error ?? 'The model could not be imported.')
          return
        }
        setModel(result.model)
        setImportMs(result.elapsed ?? 0)
        history.clear({
          ...state,
          source: 'Imported model',
          mesh: 'all',
          rotation: [0, 0, 0],
          scale: 100,
          preset: '',
          sampling: {
            ...state.sampling,
            method: result.model.parts.some((p) => p.triangles.length) ? 'Uniform surface' : 'Vertices',
          },
          appearance: { ...state.appearance, colorMode: 'Original model colors' },
        })
        viewport.current?.fit(true)
        show('canvas')
      }
      worker.onmessage = ({ data }: MessageEvent<Result>) => complete(data)
      worker.onerror = () => complete({ error: 'Unable to start the model loader.' })
      worker.onmessageerror = () => complete({ error: 'Unable to receive model geometry.' })
      worker.postMessage({ type: 'import', buffer, name: selected.name }, [buffer])
    } catch (reason) {
      if (request !== loaderId.current) return
      setImporting(false)
      setError(reason instanceof Error ? reason.message : 'Cannot read model.')
    }
  }
  const choose = async (recipe: SpatialPreset) => {
    const request = ++loaderId.current
    importTask.current?.terminate()
    setImporting(false)
    setNote('')
    setError('')
    if (recipe.relief) {
      setImporting(true)
      try {
        let preview: ImageData
        if (recipe.relief === 'type' || recipe.relief === 'arabic') {
          const [{ rasterSource }, { defaultText }] = await Promise.all([
            import('../../engines/rasterSources'),
            import('../../engines/studioSources'),
          ])
          preview = await rasterSource(
            recipe.relief === 'arabic'
              ? { ...defaultText, text: 'فن النقاط', font: 'Cairo', weight: 800, size: 200, direction: 'rtl' }
              : { ...defaultText, text: 'DOTIFY', size: 223 },
            compact,
          )
        } else {
          const { decode } = await import('../../engines/importImage')
          const path = recipe.relief === 'logo' ? 'logos/wordmark.svg' : 'portrait.jpg'
          const response = await fetch('/' + path)
          if (!response.ok) throw Error('Bundled source unavailable.')
          preview = (
            await decode(
              new File([await response.blob()], path),
              new AbortController().signal,
              recipe.relief === 'logo',
            )
          ).pixels
        }
        if (request !== loaderId.current) return
        setPixels(preview)
        setNote(
          '2.5D relief from ' + recipe.name + '. Depth comes from source pixels and extrusion settings.',
        )
      } catch (reason) {
        if (request === loaderId.current) {
          setError(reason instanceof Error ? reason.message : 'Unable to prepare relief.')
          setImporting(false)
        }
        return
      }
    }
    if (request !== loaderId.current) return
    setImporting(false)
    history.edit(() => ({
      ...defaults,
      preset: recipe.id,
      geometry: defaultGeometry(recipe.geometry),
      source: recipe.relief ? '2.5D relief' : 'Procedural',
      relief: { ...reliefDefaults, kind: recipe.relief === 'portrait' ? 'Image relief' : 'Extrusion' },
      sampling: {
        ...samplingDefaults,
        method: ['galaxy', 'fibonacci'].includes(recipe.geometry) ? 'Vertices' : 'Uniform surface',
      },
      appearance: {
        ...appearanceDefaults,
        first: recipe.first,
        second: recipe.second,
        colorMode:
          ['galaxy', 'saturn', 'orbital', 'rgb', 'dna'].includes(recipe.id) || recipe.relief === 'portrait'
            ? 'Original model colors'
            : 'Height gradient',
        size: recipe.id === 'chrome' ? 2.3 : 2.65,
      },
    }))
    viewport.current?.fit(true)
  }
  const initial = useRef({
    done: false,
    preset: new URLSearchParams(location.search).get('preset3d'),
    sample: new URLSearchParams(location.search).get('sample3d'),
  })
  useEffect(() => {
    if (!active || initial.current.done) return
    // Defer the initial action so StrictMode can cancel its rehearsal mount.
    const timer = setTimeout(() => {
      initial.current.done = true
      const sample = samples3D.find((item) => item.id === initial.current.sample)
      const preset = spatialPresets.find((item) => item.id === initial.current.preset)
      const id = Number(new URLSearchParams(location.search).get('study') ?? -1)
      if (Number.isInteger(id) && forms[id]) {
        const positions = new Float32Array(30000 * 3),
          colors = new Float32Array(positions.length)
        for (let i = 0; i < 30000; i++) {
          positions.set(surface(id, (i % 300) / 300, Math.floor(i / 300) / 100, 0, (i * 0.61803) % 1), 3 * i)
          colors.set(i % 300 < 90 ? [1, 0.16, 0.02] : [0.93, 0.94, 0.98], 3 * i)
        }
        const name = forms[id]!
        setModel({
          name,
          bytes: positions.byteLength + colors.byteLength,
          parts: [{ name, positions, colors, triangles: new Uint32Array() }],
        })
        history.clear({
          ...defaults,
          source: 'Imported model',
          preset: '',
          sampling: { ...samplingDefaults, method: 'Vertices', count: 30000 },
          appearance: { ...appearanceDefaults, colorMode: 'Original model colors' },
        })
      } else if (sample) void loadFile(sample.file)
      else if (preset) void choose(preset)
    })
    return () => clearTimeout(timer)
  })

  const forwarded = useRef<ImageData>(undefined)
  useEffect(() => {
    if (!active || !sourcePixels || forwarded.current === sourcePixels) return
    const timer = setTimeout(() => {
      forwarded.current = sourcePixels
      setPixels(sourcePixels)
      setNote('2.5D relief from your current 2D source.')
      history.edit((current) => ({
        ...current,
        source: '2.5D relief',
        preset: '',
        relief: { ...reliefDefaults, kind: 'Image relief' },
        appearance: { ...current.appearance, colorMode: 'Original model colors' },
      }))
      viewport.current?.fit(true)
    })
    return () => clearTimeout(timer)
  })
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        !active ||
        event.defaultPrevented ||
        (event.target instanceof HTMLElement && event.target.matches('input,select,textarea'))
      )
        return
      if (event.key === 'Escape' && expanded) {
        setExpanded(false)
        requestAnimationFrame(() => expander.current?.focus())
      } else if (event.key === 'Escape' && panel !== 'canvas') closeSheet()
      else if (
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        ['z', 'y'].includes(event.key.toLowerCase())
      ) {
        event.preventDefault()
        if (event.shiftKey || event.key.toLowerCase() === 'y') history.redo()
        else history.undo()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  const changeSource = (source: InputMode) => {
    if (source === '2.5D relief' && !pixels) {
      void choose(spatialPresets.find((p) => p.id === 'portrait')!)
      return
    }
    if (source === 'Imported model' && !model) {
      file.current?.click()
      return
    }
    edit('source', source)
  }
  const canRender = !!output?.cloud && !busy
  const cloud = output?.cloud
  const previewLabel = cloud
    ? `${cloud.source}, ${print.format(cloud.sizes.length)} particles. ${state.view} view.`
    : 'Preparing particle preview.'
  function inspectorRange<K extends keyof Sampling>(
    key: K,
    label: string,
    min: number,
    max: number,
    step = 1,
  ) {
    return (
      <Range
        label={label}
        min={min}
        max={max}
        step={step}
        value={Number(state.sampling[key])}
        onChange={(value) => sampling({ [key]: value }, key)}
      />
    )
  }
  function appearanceRange<K extends keyof Appearance>(key: K, label: string, min = 0, max = 100, step = 1) {
    return (
      <Range
        label={label}
        min={min}
        max={max}
        step={step}
        value={Number(state.appearance[key])}
        onChange={(value) => appearance({ [key]: value }, key)}
      />
    )
  }
  return (
    <div className="studio three-studio" hidden={!active} style={!active ? { display: 'none' } : undefined}>
      <header className="studio-header" inert={expanded}>
        <div className="studio-brand">
          <Brand />
          <span className="toolbar-divider" />
          <h1>3D workspace</h1>
        </div>
        <div className="studio-actions">
          <button className="button secondary return-2d" onClick={onBack}>
            2D Studio
          </button>
          <button
            className="icon-button"
            aria-label="Undo 3D edit"
            disabled={!history.canUndo}
            onClick={history.undo}
          >
            <Undo2 size={18} />
          </button>
          <button
            className="icon-button"
            aria-label="Redo 3D edit"
            disabled={!history.canRedo}
            onClick={history.redo}
          >
            <Redo2 size={18} />
          </button>
          <ExportButton
            workspace="Spatial"
            editor={() => ({
              state,
              model: currentSource === 'Imported model' ? model : undefined,
              pixels: currentSource === '2.5D relief' ? pixels : undefined,
              pose: viewport.current?.pose(),
            })}
            disabled={!canRender}
            getInput={() => ({
              kind: 'Spatial',
              cloud: cloud!,
              ...viewport.current!.exportCamera(),
              appearance: state.appearance,
              metadata: state,
            })}
          />
          <ThemeButton {...theme} />
        </div>
      </header>
      <main
        id={active ? 'main-content' : undefined}
        className="workspace three-workspace"
        style={{ '--inspector-width': inspector + 'px' } as React.CSSProperties}
        data-panel={panel}
        data-tall={tall}
      >
        <aside
          className={'source-panel tool-panel ' + (panel === 'sources' ? 'mobile-visible' : '')}
          id="three-sources"
          inert={expanded}
          aria-label="3D Sources"
        >
          {handle}
          <h2>3D Sources</h2>
          <button className="source-button" disabled={!canRender} onClick={() => openMotion(cloud)}>
            Motion Studio ↗
          </button>
          <div className="three-source-tabs" role="group" aria-label="3D source type">
            {(['Procedural', 'Imported model', '2.5D relief'] as const).map((kind) => (
              <button aria-pressed={kind === currentSource} key={kind} onClick={() => changeSource(kind)}>
                {kind}
              </button>
            ))}
          </div>
          <div
            className="three-sidebar"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              const input = e.dataTransfer.files[0]
              if (input) void loadFile(input)
            }}
          >
            <input
              type="file"
              ref={file}
              hidden
              aria-label="Local 3D model"
              accept=".glb,.gltf,.obj,.stl,.ply"
              onChange={(e) => {
                const picked = e.target.files?.[0]
                e.target.value = ''
                if (picked) void loadFile(picked)
              }}
            />
            <button className="button secondary" onClick={() => file.current?.click()}>
              {importing ? 'Reading source…' : 'Import local model'}
            </button>
            <p className="field-note">Drop GLB, embedded glTF, OBJ, STL or PLY here.</p>
            <details className="three-group inspector-group" open>
              <summary>Bundled models</summary>
              <div className="three-samples">
                {samples3D.map((item) => (
                  <button key={item.id} onClick={() => void loadFile(item.file)}>
                    {item.name}
                  </button>
                ))}
              </div>
            </details>
            {model && (
              <p className="field-note">
                {model.name} · {Math.ceil(model.bytes / 1024)} KiB · {model.parts.length} parts
              </p>
            )}
            <div className="desktop-three-presets">
              <h3>Particle studies</h3>
              {presetGrid()}
            </div>
          </div>
        </aside>
        <aside
          className={'styles-panel tool-panel ' + (panel === 'styles' ? 'mobile-visible' : '')}
          id="three-styles"
          inert={expanded}
          aria-label="3D Styles"
        >
          {handle}
          <h2>3D Styles</h2>
          {presetGrid()}
        </aside>
        <section
          className={'editor-viewport three-viewport ' + (expanded ? 'three-fullscreen' : '')}
          role={expanded ? 'dialog' : undefined}
          aria-modal={expanded || undefined}
          aria-label="3D particle preview"
          aria-busy={busy || importing}
        >
          <div className="viewport-top three-viewport-top">
            <div className="segmented" aria-label="3D viewport modes" role="group">
              {viewOptions.map((mode) => (
                <button key={mode} aria-pressed={state.view === mode} onClick={() => edit('view', mode)}>
                  {mode}
                </button>
              ))}
            </div>
            {expanded && (
              <button
                ref={closer}
                className="icon-button"
                aria-label="Close fullscreen preview"
                onClick={() => {
                  setExpanded(false)
                  requestAnimationFrame(() => expander.current?.focus())
                }}
              >
                <X size={18} />
              </button>
            )}
          </div>
          <div className="three-stage" data-transparent={state.view === 'Transparent'}>
            <div className="three-surface" ref={host} role="img" aria-label={previewLabel} />
            {state.view === 'Compare' && (
              <div className="three-split" aria-hidden="true">
                <span>Source</span>
                <span>Particles</span>
              </div>
            )}
            <div className="three-environment">
              <i />
              {backend}
            </div>
            {(busy || importing) && !cloud && (
              <div className="three-progress" role="status">
                {importing ? 'Validating model…' : 'Generating particles…'}
              </div>
            )}
            {error && (
              <div className="three-alert" role="alert">
                <span>{error}</span>
                <button className="icon-button" aria-label="Dismiss 3D error" onClick={() => setError('')}>
                  <X size={14} />
                </button>
              </div>
            )}
          </div>
          <div className="viewport-controls three-viewport-controls">
            <span role="status" className="three-readout">
              {cloud ? print.format(cloud.sizes.length) + ' particles' : 'Preparing source'}
              {busy && cloud ? ' · updating' : ''}
            </span>
            <div className="zoom-controls">
              <button
                className="icon-button"
                aria-label="3D zoom out"
                title="Zoom out"
                onClick={() => viewport.current?.zoom(1.2)}
              >
                <Minus size={16} />
              </button>
              <button
                className="icon-button"
                aria-label="3D zoom in"
                title="Zoom in"
                onClick={() => viewport.current?.zoom(0.83)}
              >
                <Plus size={16} />
              </button>
              <button
                className="icon-button"
                aria-label="Fit 3D object"
                title="Fit object"
                onClick={() => viewport.current?.fit()}
              >
                <Focus size={16} />
              </button>
              <button
                className="icon-button"
                aria-label="Reset 3D camera"
                title="Reset camera"
                onClick={() => viewport.current?.fit(true)}
              >
                <RotateCcw size={16} />
              </button>
              {!expanded && (
                <button
                  className="icon-button"
                  ref={expander}
                  aria-label="Expand 3D preview"
                  title="Expand preview"
                  onClick={() => setExpanded(true)}
                >
                  <Expand size={16} />
                </button>
              )}
            </div>
          </div>
        </section>
        <aside
          className={'properties-panel tool-panel ' + (panel === 'properties' ? 'mobile-visible' : '')}
          id="three-properties"
          inert={expanded}
          aria-label="3D Adjustments"
        >
          {handle}
          <InspectorResize width={inspector} setWidth={resize} />
          <h2>3D Adjustments</h2>
          <Sections space />
          <div className="three-inspector">
            <Group title="Geometry" open>
              {currentSource === 'Procedural' && (
                <>
                  <label>
                    3D geometry
                    <select
                      value={state.geometry.id}
                      onChange={(e) => {
                        edit('geometry', defaultGeometry(e.target.value))
                        viewport.current?.fit(true)
                      }}
                    >
                      {['Basic', 'Mathematical', 'Creative'].map((group) => (
                        <optgroup key={group} label={group}>
                          {Object.entries(geometryCatalog)
                            .filter(([, entry]) => entry.group === group)
                            .map(([id, entry]) => (
                              <option key={id} value={id}>
                                {entry.name}
                              </option>
                            ))}
                        </optgroup>
                      ))}
                    </select>
                  </label>
                  {Object.entries(geometryCatalog[state.geometry.id]!.params).map(
                    ([key, [label, fallback, min, max, step]]) => (
                      <Range
                        label={label}
                        key={key}
                        min={min}
                        max={max}
                        step={step}
                        value={state.geometry.values[key] ?? fallback}
                        onChange={(value) =>
                          edit(
                            'geometry',
                            { ...state.geometry, values: { ...state.geometry.values, [key]: value } },
                            key,
                          )
                        }
                      />
                    ),
                  )}
                </>
              )}
              {currentSource === 'Imported model' && (
                <label>
                  Mesh selection
                  <select value={state.mesh} onChange={(e) => edit('mesh', e.target.value)}>
                    <option value="all">All meshes / points</option>
                    {model?.parts.map((part, index) => (
                      <option key={index} value={index}>
                        {part.name} ({index + 1})
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {currentSource === '2.5D relief' && (
                <>
                  <p className="field-note">
                    {note ||
                      'Depth comes from a flat source. The original view shows a projected color plane.'}
                  </p>
                  <Select
                    label="Relief type"
                    value={state.relief.kind}
                    items={['Image displacement', 'Image relief', 'Extrusion', 'Layered']}
                    onChange={(v) => relief({ kind: v as Relief['kind'] })}
                  />
                  {state.relief.kind !== 'Extrusion' && (
                    <Range
                      label="Depth strength"
                      min={0}
                      max={160}
                      value={state.relief.depth}
                      onChange={(depth) => relief({ depth }, 'depth')}
                    />
                  )}
                  {['Extrusion', 'Image relief'].includes(state.relief.kind) && (
                    <>
                      <Range
                        label="Extrusion thickness"
                        min={0}
                        max={150}
                        value={state.relief.thickness}
                        onChange={(thickness) => relief({ thickness }, 'thickness')}
                      />
                      <Range
                        label="Front density"
                        min={0}
                        max={100}
                        value={state.relief.front}
                        onChange={(front) => relief({ front }, 'front')}
                      />
                      <Range
                        label="Back density"
                        min={0}
                        max={100}
                        value={state.relief.back}
                        onChange={(back) => relief({ back }, 'back')}
                      />
                    </>
                  )}
                  {state.relief.kind === 'Layered' && (
                    <>
                      <Range
                        label="Layers"
                        min={2}
                        max={16}
                        value={state.relief.layers}
                        onChange={(layers) => relief({ layers }, 'layers')}
                      />
                      <Range
                        label="Layer spacing"
                        min={1}
                        max={30}
                        value={state.relief.spacing}
                        onChange={(spacing) => relief({ spacing }, 'layer-spacing')}
                      />
                    </>
                  )}
                  <Range
                    label="Relief edge emphasis"
                    min={0}
                    max={100}
                    value={state.relief.edge}
                    onChange={(edge) => relief({ edge }, 'relief-edge')}
                  />
                  <Toggle
                    label="Invert relief depth"
                    value={state.relief.invert}
                    onChange={(invert) => relief({ invert })}
                  />
                </>
              )}
              <Range
                label="Object scale (%)"
                min={40}
                max={180}
                value={state.scale}
                onChange={(v) => edit('scale', v, 'scale')}
              />
              <details>
                <summary>Orientation</summary>
                {['X', 'Y', 'Z'].map((axis, i) => (
                  <Range
                    key={axis}
                    label={`Rotate ${axis} (°)`}
                    min={-180}
                    max={180}
                    value={state.rotation[i]!}
                    onChange={(value) =>
                      edit(
                        'rotation',
                        state.rotation.map((n, index) => (index === i ? value : n)),
                        axis,
                      )
                    }
                  />
                ))}
              </details>
              {meshStats && (
                <p className="field-note">
                  {print.format(meshStats.vertices)} vertices · {print.format(meshStats.triangles)} triangles
                  {currentSource === 'Imported model' ? ' · centered to 2.55 units on longest side' : ''}
                </p>
              )}
            </Group>
            <Group title="Particles" open>
              {inspectorRange('count', 'Particle count', 1000, 500000, 1000)}
              <label>
                Exact count
                <input
                  type="number"
                  aria-label="Exact particle count"
                  min={1000}
                  max={500000}
                  value={state.sampling.count}
                  onChange={(e) => {
                    const value = e.target.valueAsNumber
                    if (Number.isFinite(value))
                      sampling({ count: Math.max(1000, Math.min(500000, Math.round(value))) }, 'count')
                  }}
                />
              </label>
              {inspectorRange('density', 'Density (%)', 1, 100)}
              {currentSource !== '2.5D relief' && (
                <Select
                  label="Sampling method"
                  value={state.sampling.method}
                  items={methods}
                  onChange={(method) => sampling({ method: method as Sampling['method'] })}
                />
              )}
              <label>
                Sampling seed
                <input
                  aria-label="Sampling seed"
                  type="number"
                  min={0}
                  max={4294967295}
                  value={state.sampling.seed}
                  onChange={(e) =>
                    sampling({ seed: Math.max(0, Math.min(4294967295, Math.round(+e.target.value))) }, 'seed')
                  }
                />
              </label>
              {inspectorRange('randomness', 'Position randomness', 0, 100)}
              {inspectorRange('offset', 'Surface offset', -50, 50)}
              {state.sampling.method === 'Shell' &&
                currentSource !== '2.5D relief' &&
                inspectorRange('shell', 'Shell thickness', 0, 90)}
              {['Edges', 'Edge emphasis'].includes(state.sampling.method) &&
                currentSource !== '2.5D relief' &&
                inspectorRange('angle', 'Edge angle (°)', 1, 175)}
              {cloud?.notice && (
                <p className="field-note" role="status">
                  {cloud.notice}
                </p>
              )}
            </Group>
            <Group title="Appearance">
              {appearanceRange('size', 'Particle size', 0.7, 15, 0.1)}
              {appearanceRange('variation', 'Size variation')}
              {appearanceRange('opacity', 'Particle opacity')}
              {appearanceRange('softness', 'Softness')}
              {appearanceRange('attenuation', 'Depth size attenuation')}
              <Toggle
                label="Perspective size scaling"
                value={state.appearance.perspectiveSize}
                onChange={(perspectiveSize) => appearance({ perspectiveSize })}
              />
              <Select
                label="Particle shape"
                value={state.appearance.shape}
                items={marks3D}
                onChange={(shape) => appearance({ shape: shape as Appearance['shape'] })}
              />
            </Group>
            <Group title="Lighting">
              {appearanceRange('fade', 'Depth fade')}
              {appearanceRange('fog', 'Distance fog')}
              {appearanceRange('glow', 'Glow')}
              <Select
                label="Blending"
                value={state.appearance.additive ? 'Additive' : 'Normal'}
                items={['Normal', 'Additive']}
                onChange={(v) => appearance({ additive: v === 'Additive' })}
              />
            </Group>
            <Group title="Colors">
              <Select
                label="Color mode"
                value={state.appearance.colorMode}
                items={colorModes}
                onChange={(v) => appearance({ colorMode: v as Appearance['colorMode'] })}
              />
              {(['first', 'second', 'background'] as const).map((key, i) => (
                <label key={key} className="three-toggle">
                  {['Start color', 'End color', 'Background'][i]}
                  <input
                    type="color"
                    value={state.appearance[key]}
                    onChange={(e) => appearance({ [key]: e.target.value }, key)}
                  />
                </label>
              ))}
            </Group>
            <Group title="Camera" open>
              <Select
                label="Camera projection"
                value={state.camera}
                items={['Perspective', 'Orthographic']}
                onChange={(value) => edit('camera', value)}
              />
              <div className="three-camera-buttons">
                {cameraPresets.map((which) => (
                  <button key={which} onClick={() => viewport.current?.preset(which as CameraPreset)}>
                    {which}
                  </button>
                ))}
              </div>
              <Toggle label="Grid" value={state.grid} onChange={(v) => edit('grid', v)} />
              <Toggle label="Axes" value={state.axes} onChange={(v) => edit('axes', v)} />
              <Toggle label="Camera damping" value={state.damping} onChange={(v) => edit('damping', v)} />
              <p className="field-note">Drag to orbit. Use two fingers to zoom or pan. Double-tap to fit.</p>
            </Group>
            <Group title="Quality">
              <Select
                label="Quality profile"
                value={state.quality}
                items={qualityOptions}
                onChange={(v) => {
                  setThrottled(false)
                  edit('quality', v as Quality)
                }}
              />
              <p className="field-note">
                {profile} · {print.format(cap)} particle cap · Canvas preview draws a representative subset.
              </p>
              <dl className="three-metrics" data-testid="3d-metrics">
                <dt>Backend</dt>
                <dd>{metrics?.backend || backend}</dd>
                <dt>DPR</dt>
                <dd>{metrics?.dpr.toFixed(2) ?? '—'}</dd>
                <dt>Generation</dt>
                <dd>
                  {canRender && output?.elapsed !== undefined ? output.elapsed.toFixed(1) + ' ms' : '—'}
                </dd>
                <dt>Import</dt>
                <dd>{model ? importMs.toFixed(1) + ' ms' : '—'}</dd>
                <dt>Frame CPU</dt>
                <dd>{metrics?.ms.toFixed(1) ?? '—'} ms</dd>
                <dt>Interaction FPS</dt>
                <dd>{metrics?.fps ? Math.round(metrics.fps) : 'Idle'}</dd>
                <dt>Draw calls</dt>
                <dd>{metrics?.draws ?? 0}</dd>
                <dt>GPU geometries / textures</dt>
                <dd>
                  {metrics?.geometries ?? 0} / {metrics?.textures ?? 0}
                </dd>
              </dl>
            </Group>
          </div>
        </aside>
      </main>
      <nav ref={nav} className="mobile-tools" inert={expanded} aria-label="3D Studio tools">
        <button aria-pressed={panel === 'canvas'} onClick={() => show('canvas')}>
          <Crosshair size={18} />
          Canvas
        </button>
        <button
          aria-pressed={panel === 'sources'}
          onClick={() => show(panel === 'sources' ? 'canvas' : 'sources')}
        >
          <Grid2X2 size={18} />
          Sources
        </button>
        <button
          aria-pressed={panel === 'styles'}
          onClick={() => show(panel === 'styles' ? 'canvas' : 'styles')}
        >
          <SwatchBook size={18} />
          Styles
        </button>
        <button
          aria-pressed={panel === 'properties'}
          onClick={() => show(panel === 'properties' ? 'canvas' : 'properties')}
        >
          <SlidersHorizontal size={18} />
          Adjustments
        </button>
      </nav>
    </div>
  )

  function presetGrid() {
    return (
      <div className="preset-tiles three-presets">
        {spatialPresets.map((recipe) => (
          <button
            key={recipe.id}
            aria-pressed={state.preset === recipe.id}
            onClick={() => void choose(recipe)}
          >
            <img src={'/studies/3d/' + recipe.id + '.webp'} loading="lazy" alt="" />
            <span>
              {recipe.name}
              {recipe.relief ? ' · 2.5D' : ''}
            </span>
          </button>
        ))}
      </div>
    )
  }
}
