import { Sections } from './Sections'
import { current } from '../projects/local'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Upload } from 'lucide-react'
import { defaults, looks, modes, type Settings } from '../engines/image'
import type { GeneratedSource } from '../engines/studioSources'
import type { Source } from '../engines/importImage'
import { decode } from '../engines/importImage'
import './images.css'
import { freshPreparation, suggest, type Preparation } from '../engines/preparation'
import { useHistory } from '../hooks/useHistory'
import { clearTransfer, getTransfer } from './transfer'
import { useCanvasGestures } from './useCanvasGestures'

type Result = {
  source: Source
  generated?: GeneratedSource
  settings: Settings
  pixels: ImageData
  count: number
  prepared?: ImageData
  marks?: Float32Array
}
type Display = 'Original' | 'Particles' | 'Compare'

export function useImageTools(
  acceptTransfer = false,
  initial?: { source: GeneratedSource; settings: Partial<Settings>; id: string },
) {
  const transfer = acceptTransfer ? getTransfer() : undefined
  const saved =
    acceptTransfer && current?.card.kind === 'Planar'
      ? (current.data.editor as {
          uploaded?: Source
          value: {
            settings: Settings
            preparation: Preparation
            look: string
            generated: GeneratedSource | undefined
          }
        })
      : undefined
  const [uploaded, setUploaded] = useState(saved?.uploaded ?? transfer?.source)
  const [raster, setRaster] = useState<{ description: GeneratedSource; source: Source }>()
  const history = useHistory(
    saved?.value ?? {
      settings: initial ? { ...defaults, ...initial.settings } : (transfer?.settings ?? defaults),
      preparation: freshPreparation,
      look: initial?.id ?? '',
      generated: initial?.source,
    },
  )
  const { settings, preparation, look, generated } = history.value
  const uploadedState = useRef(history.value)
  useEffect(() => {
    if (uploaded && !generated) uploadedState.current = history.value
  }, [uploaded, generated, history.value])
  const source = generated
    ? raster?.description.kind === generated.kind
      ? raster.source
      : undefined
    : uploaded
  const [masking, setMasking] = useState(false)
  const [enhancement, setEnhancement] = useState<{
    before: Settings
    after?: Settings
    viewingBefore: boolean
  }>()
  const transferSettings = useRef(transfer?.settings)
  useEffect(() => {
    if (transferSettings.current) clearTransfer()
  }, [])
  const [result, setResult] = useState<Result>()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(100)
  const [display, setDisplay] = useState<Display>('Particles')
  const [split, setSplit] = useState(50)
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])

  function reset() {
    history.edit((value) => ({
      ...value,
      settings: {
        ...defaults,
        logo: value.settings.logo,
        transparent: !!value.settings.logo,
        spacing: value.generated ? 6 : defaults.spacing,
        size: value.generated || value.settings.logo ? 86 : defaults.size,
      },
      preparation: freshPreparation,
      look: '',
    }))
    setMasking(false)
    setEnhancement(undefined)
    setDisplay('Particles')
    setSplit(50)
    setError('')
  }
  function remove() {
    request.current?.abort()
    setUploaded(undefined)
    setRaster(undefined)
    setResult(undefined)
    setLoading(false)
    setProgress(100)
    history.clear({ settings: defaults, preparation: freshPreparation, look: '', generated: undefined })
    setMasking(false)
    setEnhancement(undefined)
  }
  async function open(input: File | string, logo = false) {
    request.current?.abort()
    const task = new AbortController()
    request.current = task
    setLoading(true)
    setError('')
    try {
      let file = input
      if (typeof file === 'string') {
        const response = await fetch('/' + file, { signal: task.signal })
        if (!response.ok) throw Error('Sample unavailable.')
        file = new File([await response.blob()], file)
      }
      const next = await decode(file, task.signal, logo)
      if (task.signal.aborted) return false
      history.clear({
        settings: logo
          ? { ...defaults, logo: 'Silhouette', transparent: true, spacing: 6, size: 86 }
          : defaults,
        preparation: freshPreparation,
        look: '',
        generated: undefined,
      })
      setMasking(false)
      setEnhancement(undefined)
      setDisplay('Particles')
      setSplit(50)
      setProgress(0)
      setResult(undefined)
      setUploaded(next)
      setRaster(undefined)
      return true
    } catch (e) {
      if (!task.signal.aborted) setError(e instanceof Error ? e.message : 'Cannot read image.')
      return false
    } finally {
      if (!task.signal.aborted) setLoading(false)
    }
  }

  useEffect(() => {
    if (!generated) return
    let active = true
    const timer = setTimeout(async () => {
      try {
        setProgress(0)
        setError('')
        const compact = matchMedia('(max-width: 820px)').matches || navigator.hardwareConcurrency <= 4
        const { rasterSource } = await import('../engines/rasterSources')
        if (!active) return
        const pixels = await rasterSource(generated, compact)
        if (active)
          setRaster({
            description: generated,
            source: {
              name: generated.kind === 'text' ? 'Text' : generated.shape,
              compact,
              pixels,
              bytes: 0,
              width: pixels.width,
              height: pixels.height,
            },
          })
      } catch (error) {
        if (active) {
          setProgress(100)
          setError(
            error instanceof Error && error.message.startsWith('Use up to')
              ? error.message
              : 'Could not render the source. Try selecting the font again.',
          )
        }
      }
    }, 85)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [generated])

  useEffect(() => {
    if (!source || (generated && raster?.description !== generated)) return
    let active = true
    let worker: Worker | undefined
    const fail = () => {
      if (!active) return
      worker?.terminate()
      setProgress(100)
      setError('Preview failed. Try a smaller image or reset settings.')
    }
    const timer = setTimeout(() => {
      setProgress(0)
      try {
        worker = new Worker(new URL('../workers/image.worker.ts', import.meta.url), { type: 'module' })
        worker.onerror = fail
        worker.onmessage = ({ data }) => {
          if (!active) return
          if ('progress' in data) return setProgress(data.progress)
          setResult({
            source,
            generated,
            settings,
            pixels: new ImageData(data.data, data.width, data.height),
            count: data.count,
            prepared: data.prepared,
            marks: data.marks,
          })
          setProgress(100)
          worker?.terminate()
        }
        worker.onmessageerror = fail
        worker.postMessage({
          pixels: source.pixels,
          compact: source.compact,
          settings,
          preparation,
          collectMarks: true,
        })
      } catch {
        fail()
      }
    }, 45)
    return () => {
      active = false
      clearTimeout(timer)
      worker?.terminate()
    }
  }, [source, settings, preparation, generated, raster])
  const visibleResult =
    result?.source === source || (generated && result?.generated?.kind === generated.kind)
      ? result
      : undefined
  return {
    editor: { uploaded: generated ? undefined : uploaded, value: history.value },
    source: visibleResult?.source ?? source,
    pending:
      !error &&
      (loading ||
        (!!(source || generated) &&
          (progress < 100 ||
            !result ||
            result.settings !== settings ||
            result.generated !== generated ||
            result.source !== source))),
    generated,
    compose: (description: GeneratedSource, patch?: Partial<Settings>, id = '', group?: string) => {
      request.current?.abort()
      setLoading(false)
      setMasking(false)
      setEnhancement(undefined)
      history.edit(
        (value) => ({
          ...value,
          generated: description,
          look: id,
          preparation: value.generated === description ? value.preparation : freshPreparation,
          settings: patch ? { ...defaults, ...patch } : { ...value.settings, logo: undefined },
        }),
        group,
      )
    },
    showUploaded: () => {
      const previous = uploadedState.current
      setProgress(100)
      setError('')
      history.edit((value) => (value.generated ? { ...previous, generated: undefined } : value))
    },
    settings,
    result: visibleResult,
    loading,
    progress,
    error,
    display,
    split,
    look,
    open,
    remove,
    reset,
    dismiss: () => setError(''),
    setSplit,
    setDisplay,
    preparation,
    masking,
    setMasking,
    editPreparation: (patch: Partial<Preparation>, group?: string) =>
      history.edit((value) => ({ ...value, preparation: { ...value.preparation, ...patch } }), group),
    undo: history.undo,
    redo: history.redo,
    canUndo: history.canUndo,
    canRedo: history.canRedo,
    enhance: () => {
      if (!source) return
      setEnhancement({ before: settings, viewingBefore: false })
      history.edit((value) => ({
        ...value,
        look: '',
        settings: { ...value.settings, ...suggest(result?.prepared ?? source.pixels) },
      }))
    },
    enhancement,
    compareEnhancement: () => {
      if (!enhancement) return
      const next = enhancement.viewingBefore ? enhancement.after : enhancement.before
      if (!next) return
      history.edit((value) => ({ ...value, look: '', settings: next }))
      setEnhancement({
        ...enhancement,
        after: enhancement.viewingBefore ? enhancement.after : settings,
        viewingBefore: !enhancement.viewingBefore,
      })
    },
    edit: (patch: Partial<Settings>, group?: string) =>
      history.edit((value) => ({ ...value, look: '', settings: { ...value.settings, ...patch } }), group),
    apply: (name: string) =>
      history.edit((value) => ({ ...value, look: name, settings: { ...defaults, ...looks[name] } })),
  }
}
type Tools = ReturnType<typeof useImageTools>

export function ImageInput({
  tools,
  open,
  showStyles = true,
  logo = false,
}: {
  tools: Tools
  open: (file: File | string) => void
  showStyles?: boolean
  logo?: boolean
}) {
  const picker = useRef<HTMLInputElement>(null)
  const { source } = tools
  return (
    <div className="image-input">
      <input
        hidden
        ref={picker}
        type="file"
        aria-label="Local image"
        accept={logo ? 'image/png,image/svg+xml' : 'image/png,image/jpeg,image/webp,image/svg+xml'}
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) open(file)
          event.target.value = ''
        }}
      />
      <button className="drop" onClick={() => picker.current?.click()}>
        <Upload size={17} />
        {logo ? 'Import logo' : source && !tools.generated ? 'Replace image' : 'Import image'}
        <small>{logo ? 'Transparent PNG or simple SVG' : 'Drop PNG, JPEG, WebP or SVG'}</small>
      </button>
      {source && !tools.generated && (
        <div className="file-info">
          <span translate="no">{source.name}</span>
          <br />
          {source.width} × {source.height} · {Math.ceil(source.bytes / 1024)} KB
          <button onClick={tools.remove}>Remove image</button>
        </div>
      )}
      <p className="panel-label">{logo ? 'Sample logo' : 'Sample images'}</p>
      <div className="samples">
        {(logo ? ['logos/wordmark.svg'] : ['astronaut.png', 'summit.svg', 'portrait.jpg']).map((name, i) => (
          <button key={name} onClick={() => open(name)}>
            <img src={'/' + name} alt="" />
            {logo ? 'DOTIFY wordmark' : ['Astronaut', 'Summit', 'Portrait'][i]}
          </button>
        ))}
      </div>
      {source && !tools.generated && !logo && showStyles && <ImageStyles tools={tools} />}
    </div>
  )
}

export function ImageStyles({ tools }: { tools: Tools }) {
  return (
    <div className="image-styles">
      <div className="preset-tiles">
        {Object.keys(looks).map((name, index) => (
          <button key={name} aria-pressed={tools.look === name} onClick={() => tools.apply(name)}>
            <img src={`/studies/style-${index}.webp`} alt="" loading="lazy" />
            <span>{name}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

const sliders = [
  ['size', 'Dot size', 10, 180],
  ['density', 'Dot density', 1, 100],
  ['spacing', 'Dot spacing', 2, 24],
  ['brightness', 'Brightness', -100, 100],
  ['contrast', 'Contrast', -50, 150],
  ['gamma', 'Gamma', 0.2, 3],
  ['threshold', 'Threshold', 0, 100],
  ['opacity', 'Opacity', 0, 100],
  ['randomness', 'Randomness', 0, 100],
] as const

export function ImageProperties({ tools, children }: { tools: Tools; children?: ReactNode }) {
  const { settings: s, edit } = tools
  return (
    <div className="property-group image-settings">
      {children}
      <Sections />
      <details data-section="Particle appearance" open className="inspector-group">
        <summary>Particle appearance</summary>
        <label>
          Processing mode
          <select value={s.mode} onChange={(e) => edit({ mode: e.target.value as Settings['mode'] })}>
            {modes.map((mode) => (
              <option key={mode}>{mode}</option>
            ))}
          </select>
        </label>
        <label>
          Particle shape
          <select value={s.shape} onChange={(e) => edit({ shape: e.target.value as Settings['shape'] })}>
            {['Circle', 'Square', 'Cross'].map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <SliderGroup tools={tools} keys={['size', 'density', 'spacing', 'opacity', 'randomness']} />
        <label>
          Particle sizing
          <select
            value={s.sizing ?? 'Luminance'}
            onChange={(e) => edit({ sizing: e.target.value as Settings['sizing'] })}
          >
            <option>Uniform</option>
            <option>Luminance</option>
            <option>Detail-aware</option>
          </select>
        </label>
      </details>
      <details open data-section="Tone" className="inspector-group">
        <summary>Tone</summary>
        <div className="enhance-actions">
          <button className="button secondary" onClick={tools.enhance}>
            Auto Enhance
          </button>
          {tools.enhancement && (
            <button className="button secondary" onClick={tools.compareEnhancement}>
              {tools.enhancement.viewingBefore ? 'Show enhanced' : 'Show before enhancement'}
            </button>
          )}
        </div>
        <SliderGroup tools={tools} keys={['brightness', 'contrast', 'gamma', 'threshold']} />
        <label className="color-row">
          Inversion{' '}
          <input type="checkbox" checked={s.invert} onChange={(e) => edit({ invert: e.target.checked })} />
        </label>
        <button
          className="button secondary"
          onClick={() =>
            edit({
              brightness: defaults.brightness,
              contrast: defaults.contrast,
              gamma: defaults.gamma,
              threshold: defaults.threshold,
              invert: defaults.invert,
            })
          }
        >
          Reset tone
        </button>
      </details>
      <details data-section="Color" className="inspector-group">
        <summary>Color</summary>
        <label className="color-row">
          Foreground
          <input
            disabled={s.logo ? s.logo === 'Original color' : s.original || s.mode === 'RGB Particles'}
            type="color"
            value={s.foreground}
            onChange={(e) => edit({ foreground: e.target.value })}
          />
        </label>
        <label className="color-row">
          Background
          <input
            disabled={s.transparent}
            type="color"
            value={s.background}
            onChange={(e) => edit({ background: e.target.value })}
          />
        </label>
        {(
          [
            ['original', 'Original image colors'],
            ['transparent', 'Transparent background'],
          ] as const
        )
          .filter(([key]) => key !== 'original' || !s.logo)
          .map(([key, label]) => (
            <label key={key} className="color-row">
              {label}
              <input
                disabled={key === 'original' && !!s.logo}
                type="checkbox"
                checked={s[key]}
                onChange={(e) => edit({ [key]: e.target.checked })}
              />
            </label>
          ))}
      </details>
      <details className="inspector-group">
        <summary>Advanced</summary>
        <label>
          Processing quality
          <select
            value={s.quality ?? 'Auto'}
            onChange={(e) => edit({ quality: e.target.value as Settings['quality'] })}
          >
            <option>Auto</option>
            <option>Draft</option>
            <option>Fine</option>
          </select>
        </label>
        <p className="field-note">
          Preview resolution and particle count adapt to the source and quality setting.
        </p>
        {tools.result && (
          <p className="field-note">
            {tools.result.pixels.width} × {tools.result.pixels.height} px ·{' '}
            {tools.result.count.toLocaleString()} particles
          </p>
        )}
        <label className="seed-row">
          Seed
          <input
            type="number"
            min={0}
            max={4294967295}
            value={s.seed}
            onChange={(e) => edit({ seed: Math.min(4294967295, Math.max(0, Math.floor(+e.target.value))) })}
          />
        </label>
      </details>
      {!tools.generated && (
        <details className="inspector-group">
          <summary>Image preparation</summary>
          <PreparationFields tools={tools} />
        </details>
      )}
    </div>
  )
}

function SliderGroup({ tools, keys }: { tools: Tools; keys: string[] }) {
  const prefix = useId()
  return sliders
    .filter(([key]) => keys.includes(key))
    .map(([key, label, min, max]) => {
      const step = key === 'gamma' ? 0.05 : 1
      const value = tools.settings[key]
      return (
        <div key={key} className="range-field inspector-range">
          <div>
            <label htmlFor={`${prefix}-${key}`}>{label}</label>
            <input
              type="number"
              aria-label={label + ' value'}
              min={min}
              max={max}
              step={step}
              value={value}
              onChange={(e) => {
                if (Number.isFinite(e.target.valueAsNumber))
                  tools.edit({ [key]: Math.min(max, Math.max(min, e.target.valueAsNumber)) }, key)
              }}
            />
          </div>
          <input
            id={`${prefix}-${key}`}
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            style={{ '--progress': ((value - min) * 100) / (max - min) + '%' } as React.CSSProperties}
            onChange={(e) => tools.edit({ [key]: e.target.valueAsNumber }, key)}
          />
        </div>
      )
    })
}

function PreparationFields({ tools }: { tools: Tools }) {
  const { preparation: prep, editPreparation: edit } = tools
  return (
    <>
      <div className="prep-buttons">
        <button onClick={() => edit({ rotation: (prep.rotation + 3) % 4 })}>Rotate left</button>
        <button onClick={() => edit({ rotation: (prep.rotation + 1) % 4 })}>Rotate right</button>
        <button aria-pressed={prep.flipX} onClick={() => edit({ flipX: !prep.flipX })}>
          Flip horizontal
        </button>
        <button aria-pressed={prep.flipY} onClick={() => edit({ flipY: !prep.flipY })}>
          Flip vertical
        </button>
      </div>
      <label>
        Crop aspect ratio
        <select value={prep.ratio} onChange={(e) => edit({ ratio: Number(e.target.value) })}>
          <option value={0}>Original</option>
          <option value={1}>1:1 Square</option>
          <option value={4 / 5}>4:5 Portrait</option>
          <option value={16 / 9}>16:9 Landscape</option>
          <option value={3 / 2}>3:2 Photo</option>
        </select>
      </label>
      {(
        [
          ['trim', 'Crop amount', 75],
          ['x', 'Crop horizontal position', 100],
          ['y', 'Crop vertical position', 100],
        ] as const
      ).map(([key, label, max]) => (
        <label key={key} className="prep-range">
          {label} <output>{prep[key]}%</output>
          <input
            aria-label={label}
            type="range"
            min={0}
            max={max}
            value={prep[key]}
            onChange={(e) => edit({ [key]: e.target.valueAsNumber }, key)}
          />
        </label>
      ))}
      <div className="prep-buttons">
        <button
          aria-pressed={tools.masking}
          onClick={() => {
            tools.setMasking(!tools.masking)
            if (!tools.masking) tools.setDisplay('Original')
          }}
        >
          Erase mask
        </button>
        <button disabled={!prep.mask.length} onClick={() => edit({ mask: [] })}>
          Clear mask
        </button>
        <button
          onClick={() => {
            tools.setMasking(false)
            edit(freshPreparation)
          }}
        >
          Reset preparation
        </button>
      </div>
      {tools.masking && (
        <p className="field-note">Drag across the original image to erase. Undo restores the last stroke.</p>
      )}
    </>
  )
}

function Pixels({ image, label }: { image: ImageData; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    ref.current?.getContext('2d', { willReadFrequently: true })?.putImageData(image, 0, 0)
  }, [image])
  return <canvas ref={ref} width={image.width} height={image.height} role="img" aria-label={label} />
}

export function DisplaySwitch({ tools }: { tools: Tools }) {
  return (
    <div className="segmented">
      {(['Original', 'Particles', 'Compare'] as const).map((name) => (
        <button key={name} aria-pressed={tools.display === name} onClick={() => tools.setDisplay(name)}>
          {name}
        </button>
      ))}
    </div>
  )
}

export function ImagePreview({
  tools,
  zoom,
  onZoom,
}: {
  tools: Tools
  zoom: number
  onZoom?: (zoom: number) => void
}) {
  const { source, result, settings, split, display } = tools
  const prepared = result?.prepared ?? source?.pixels
  const { position, gesture } = useCanvasGestures(zoom, onZoom, tools)
  if (!source || !prepared) return null
  const aspect = prepared.width / prepared.height
  return (
    <div className="image-stage" data-interactive={!!onZoom} data-masking={tools.masking} {...gesture}>
      <div
        className="image-frame"
        style={{
          width: 'min(100cqw, ' + 100 * aspect + 'cqh)',
          aspectRatio: aspect,
          transform: `translate(${position.x}px, ${position.y}px) scale(${zoom})`,
        }}
      >
        {display !== 'Original' && result && (
          <div
            className="pixel-layer"
            style={{ background: settings.transparent ? 'transparent' : settings.background }}
          >
            <Pixels image={result.pixels} label="Converted image" />
          </div>
        )}
        {display !== 'Particles' && (
          <div
            className="pixel-layer checker"
            style={{ clipPath: display === 'Compare' ? 'inset(0 ' + (100 - split) + '% 0 0)' : undefined }}
          >
            <Pixels image={prepared} label="Original image" />
          </div>
        )}
        {display === 'Compare' && (
          <>
            <span className="split" style={{ left: split + '%' }} />
            <input
              aria-label="Comparison position"
              type="range"
              value={split}
              onChange={(e) => tools.setSplit(+e.target.value)}
            />
          </>
        )}
      </div>
    </div>
  )
}
