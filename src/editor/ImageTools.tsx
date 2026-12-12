import { useEffect, useRef, useState } from 'react'
import { Upload } from 'lucide-react'
import { defaults, looks, modes, type Settings } from '../engines/image'
import { decode, type Source } from '../engines/importImage'
import './images.css'

type Result = { pixels: ImageData; count: number }
type Display = 'Original' | 'Particles' | 'Compare'

export function useImageTools() {
  const [source, setSource] = useState<Source>()
  const [settings, setSettings] = useState(defaults)
  const [result, setResult] = useState<Result>()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(100)
  const [display, setDisplay] = useState<Display>('Particles')
  const [split, setSplit] = useState(50)
  const [look, setLook] = useState('')
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])

  function reset() {
    setLook('')
    setSettings({ ...defaults })
    setDisplay('Particles')
    setSplit(50)
    setError('')
  }
  function remove() {
    request.current?.abort()
    setSource(undefined)
    setResult(undefined)
    setLoading(false)
    setProgress(100)
    reset()
  }
  async function open(input: File | string) {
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
      const next = await decode(file, task.signal)
      if (task.signal.aborted) return false
      reset()
      setProgress(0)
      setResult(undefined)
      setSource(next)
      return true
    } catch (e) {
      if (!task.signal.aborted) setError(e instanceof Error ? e.message : 'Cannot read image.')
      return false
    } finally {
      if (!task.signal.aborted) setLoading(false)
    }
  }

  useEffect(() => {
    if (!source) return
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
          setResult({ pixels: new ImageData(data.data, data.width, data.height), count: data.count })
          setProgress(100)
          worker?.terminate()
        }
        worker.onmessageerror = fail
        worker.postMessage({ pixels: source.pixels, compact: source.compact, settings })
      } catch {
        fail()
      }
    }, 45)
    return () => {
      active = false
      clearTimeout(timer)
      worker?.terminate()
    }
  }, [source, settings])
  return {
    source,
    settings,
    result,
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
    edit: (patch: Partial<Settings>) => {
      setLook('')
      setSettings((current) => ({ ...current, ...patch }))
    },
    apply: (name: string) => {
      setLook(name)
      setSettings({ ...defaults, ...looks[name] })
    },
  }
}
type Tools = ReturnType<typeof useImageTools>

export function ImageInput({ tools, open }: { tools: Tools; open: (file: File | string) => void }) {
  const picker = useRef<HTMLInputElement>(null)
  const { source } = tools
  return (
    <div className="image-input">
      <input
        hidden
        ref={picker}
        type="file"
        aria-label="Local image"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) open(file)
          event.target.value = ''
        }}
      />
      <button className="drop" onClick={() => picker.current?.click()}>
        <Upload size={17} />
        {source ? 'Replace image' : 'Import image'}
        <small>Drop PNG, JPEG, WebP or SVG</small>
      </button>
      {source && (
        <div className="file-info">
          {source.name}
          <br />
          {source.width} × {source.height} · {Math.ceil(source.bytes / 1024)} KB
          <button onClick={tools.remove}>Remove image</button>
        </div>
      )}
      <p className="panel-label">Sample images</p>
      <div className="samples">
        {['astronaut.png', 'summit.svg'].map((name, i) => (
          <button key={name} onClick={() => open(name)}>
            <img src={'/' + name} alt="" />
            {i ? 'Summit' : 'Astronaut'}
          </button>
        ))}
      </div>
      {source && (
        <>
          <p className="panel-label">Image presets</p>
          {Object.keys(looks).map((name) => (
            <button
              className="source-button"
              key={name}
              aria-pressed={tools.look === name}
              onClick={() => tools.apply(name)}
            >
              {name}
            </button>
          ))}
        </>
      )}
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

export function ImageProperties({ tools }: { tools: Tools }) {
  const { settings: s, edit } = tools
  return (
    <div className="property-group image-settings">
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
      {sliders.map(([key, label, min, max]) => (
        <label key={key} className="range-field">
          <span>
            {label}
            <output>{s[key]}</output>
          </span>
          <input
            type="range"
            aria-label={label}
            min={min}
            max={max}
            step={key === 'gamma' ? 0.05 : 1}
            value={s[key]}
            style={{ '--progress': ((s[key] - min) * 100) / (max - min) + '%' } as React.CSSProperties}
            onChange={(e) => edit({ [key]: e.target.valueAsNumber })}
          />
        </label>
      ))}
      <label className="color-row">
        Foreground
        <input
          disabled={s.original || s.mode === 'RGB Particles'}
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
          ['invert', 'Inversion'],
        ] as const
      ).map(([key, label]) => (
        <label key={key} className="color-row">
          {label}
          <input type="checkbox" checked={s[key]} onChange={(e) => edit({ [key]: e.target.checked })} />
        </label>
      ))}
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
    </div>
  )
}

function Pixels({ image, label }: { image: ImageData; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    ref.current?.getContext('2d')?.putImageData(image, 0, 0)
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

export function ImagePreview({ tools, zoom }: { tools: Tools; zoom: number }) {
  const { source, result, settings, split, display } = tools
  if (!source) return null
  const aspect = source.width / source.height
  return (
    <div className="image-stage">
      <div
        className="image-frame"
        style={{
          width: 'min(100cqw, ' + 100 * aspect + 'cqh)',
          aspectRatio: aspect,
          transform: 'scale(' + zoom + ')',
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
            <Pixels image={source.pixels} label="Original image" />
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
