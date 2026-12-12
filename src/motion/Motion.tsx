import type { Input } from '../export/scene'
import { current as opened } from '../projects/local'
import { ExportButton } from '../export/Button'
import { useState, useRef, useEffect, useLayoutEffect, type CSSProperties } from 'react'
import {
  Pause,
  Play,
  Undo2,
  Redo2,
  Maximize,
  SkipBack,
  SkipForward,
  StepBack,
  StepForward,
  RotateCcw,
  Square,
  Rewind,
} from 'lucide-react'
import { ThemeButton, type ThemeProps } from '../components/Chrome'
import { useHistory } from '../hooks/useHistory'
import { geometryCatalog } from '../three/catalog'
import {
  recipe,
  recipes,
  clamp,
  effects,
  track,
  channels,
  curves,
  ease,
  interactions,
  type Project,
  type Track,
  type Key,
} from './model'
import { Stage } from './stage'
import type { Capture } from './entry'
import './motion.css'

function lettering(name: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 900
  canvas.height = 380
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = 'white'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = 'bold 230px sans-serif'
  ctx.fillText(name === 'Logo' ? '◈' : name, 450, 190, 850)
  return ctx.getImageData(0, 0, 900, 380)
}
function select(label: string, value: string, options: string[], set: (v: string) => void) {
  return (
    <label>
      {label}
      <select aria-label={label} value={value} onChange={(e) => set(e.target.value)}>
        {options.map((item) => (
          <option key={item}>{item}</option>
        ))}
      </select>
    </label>
  )
}
function number(
  label: string,
  value: number,
  min: number,
  max: number,
  set: (v: number) => void,
  step = 0.01,
) {
  return (
    <label>
      {label}
      <input
        aria-label={label}
        type="number"
        min={min}
        max={max}
        step={step}
        value={+value.toFixed(4)}
        onChange={(e) => {
          if (Number.isFinite(e.target.valueAsNumber)) set(clamp(e.target.valueAsNumber, min, max))
        }}
      />
    </label>
  )
}
function toggle(label: string, value: boolean, set: (v: boolean) => void) {
  return (
    <label>
      {label}
      <input type="checkbox" checked={value} onChange={() => set(!value)} />
    </label>
  )
}
const cameraMoves: Record<string, [string, number, number][]> = {
  Orbit: [['Orbit', 0, 360]],
  'Dolly in': [['Camera Z', 6, 3]],
  'Dolly out': [['Camera Z', 3, 6]],
  Pan: [
    ['Camera X', -1, 1],
    ['Target X', -1, 1],
  ],
  Zoom: [['Zoom', 0.6, 1.3]],
  Roll: [['Roll', -30, 30]],
  Target: [['Target Y', -0.6, 0.6]],
  Cinematic: [
    ['Orbit', -65, 60],
    ['Camera Y', 1, -0.5],
    ['Zoom', 0.7, 1.25],
  ],
}
const modes = ['Sources', 'Effects', 'Keys', 'Camera', 'Pointer', 'Scroll', 'Timing']
export default function Motion({
  request,
  close,
  ...theme
}: ThemeProps & { request: { source?: Capture } | null; close: () => void }) {
  const history = useHistory(
    recipe(clamp(Math.floor(Number(new URLSearchParams(location.search).get('motion')) || 0), 0, 29)),
  )
  const p = history.value
  const [simple, setSimple] = useState(
    () => !location.search.includes('motion=') || location.search.includes('simple=1'),
  )
  const [direction, direct] = useState('Forward')
  const [tall, expand] = useState(false)
  const [index, choose] = useState(0),
    [tab, setTab] = useState(() =>
      matchMedia('(max-width:720px)').matches ? '' : simple ? 'Timing' : 'Effects',
    ),
    [channel, setChannel] = useState('Intensity')
  const [width, setWidth] = useState(308)
  const [focus, setFocus] = useState(false),
    [mobile, setMobile] = useState(false),
    [fold, setFold] = useState(false),
    [zoom, setZoom] = useState(1)
  const [assets, setAssets] = useState<Record<string, Capture>>({})
  const [restored, restore] = useState<Record<string, Extract<Input, { kind: 'Motion' }>>>({})
  const [status, setStatus] = useState(''),
    [reading, report] = useState({ time: 0, playing: false, fps: 0, backend: '', limit: 0 })
  const [keyIndex, setKey] = useState(0)
  useEffect(() => {
    if (!request) return
    const load = (event: Event) => {
      const scene = (event as CustomEvent<Extract<Input, { kind: 'Motion' }>>).detail
      const count = Object.keys(assets).length
      if (count > 6 || Object.keys(restored).length >= 2) {
        setStatus('Session capture limit reached. Reopen Studio to edit this import.')
        return
      }
      const a = 'Import ' + (count + 1),
        b = 'Import ' + (count + 2)
      setAssets((old) => ({ ...old, [a]: scene.a, [b]: scene.b }))
      restore((old) => ({ ...old, [a]: scene }))
      history.edit(() => ({ ...scene.project, a, b }))
      choose(0)
      setKey(0)
    }
    window.addEventListener('dotify-import-motion', load)
    return () => window.removeEventListener('dotify-import-motion', load)
  }, [assets, history, request, restored])
  useEffect(() => {
    if (opened?.data.scene.project) {
      const timer = setTimeout(() =>
        window.dispatchEvent(new CustomEvent('dotify-import-motion', { detail: opened?.data.scene })),
      )
      return () => clearTimeout(timer)
    }
  }, [])
  const dialog = useRef<HTMLDialogElement>(null),
    gpu = useRef<HTMLCanvasElement>(null),
    cpu = useRef<HTMLCanvasElement>(null),
    stage = useRef<Stage | null>(null)
  const scroll = useRef<HTMLDivElement>(null)
  const selected = Math.min(index, p.tracks.length - 1),
    clip = p.tracks[selected]!
  const keys = clip.keys[channel] ?? [],
    key = keys[keyIndex]
  const patch = (changes: Partial<Project>, group?: string) =>
    history.edit((old) => ({ ...old, ...changes }), group)
  const edit = (changes: Partial<Track>, group?: string) =>
    patch({ tracks: p.tracks.map((item, i) => (i === selected ? { ...item, ...changes } : item)) }, group)
  const seek = (t: number) => {
    if (stage.current) {
      stage.current.playing = false
      stage.current.seek(t)
    }
  }
  const s = p.scroll,
    ptr = p.pointer
  const active = !!request
  useEffect(() => {
    if (!request?.source) return
    const timer = setTimeout(() => {
      const name = 'Capture ' + (Object.keys(assets).length + 1)
      if (Object.keys(assets).length >= 8) {
        setStatus('Eight captures stored. Reopen the page to clear session assets.')
        return
      }
      setAssets((old) => ({ ...old, [name]: request.source! }))
      history.edit((old) => ({ ...old, a: name }))
    }, 0)
    return () => clearTimeout(timer)
    // Capture once per Studio handoff.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request])
  useEffect(() => {
    if (!active) return
    const modal = dialog.current!
    modal.showModal()
    const engine = new Stage(gpu.current!, cpu.current!, p, () =>
      report({
        time: engine.time,
        playing: engine.playing,
        fps: engine.fps,
        backend: engine.fallback ? 'Canvas' : 'WebGL 2',
        limit: engine.fallback ? Math.min(5000, engine.limit) : engine.limit,
      }),
    )
    stage.current = engine
    engine.seek(s.enabled ? 0 : p.duration * 0.36)
    return () => {
      engine.dispose()
      stage.current = null
      modal.close()
    }
    // Project updates use the existing renderer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active])
  useLayoutEffect(() => {
    stage.current?.update(p)
  }, [p])
  const { a, b, count, seed, match } = p
  useEffect(() => {
    if (!active) return
    const saved = restored[a]
    if (
      saved &&
      assets[b] === saved.b &&
      count === saved.project.count &&
      seed === saved.project.seed &&
      match === saved.project.match
    ) {
      stage.current?.setData(saved.a, saved.b)
      stage.current?.seek(saved.time)
      queueMicrotask(() => setStatus(''))
      return
    }
    const worker = new Worker(new URL('./source.worker.ts', import.meta.url), { type: 'module' })
    const resolve = (id: string) => assets[id] ?? (geometryCatalog[id] ? id : lettering(id))
    queueMicrotask(() => setStatus('Matching particles…'))
    worker.onmessage = ({ data }) => {
      setStatus(data.error ?? '')
      if (data.a) {
        stage.current?.setData(data.a, data.b)
        if (gpu.current) gpu.current.dataset.match = String(data.correspondence)
      }
      worker.terminate()
    }
    worker.onerror = () => setStatus('Could not prepare sources. Choose another pair.')
    worker.postMessage({ a: resolve(a), b: resolve(b), count, seed, method: match })
    return () => worker.terminate()
  }, [active, a, b, count, seed, match, assets, restored])
  function scrub() {
    const el = scroll.current!
    const ratio = (s.horizontal ? el.scrollLeft : el.scrollTop) / s.distance
    let t = clamp((ratio * 100 - s.start) / (s.end - s.start) + s.offset)
    if (s.steps) t = Math.round(t * s.steps) / s.steps
    stage.current?.scroll((s.reverse ? 1 - t : t) * p.duration)
  }
  useEffect(() => {
    if (active && s.enabled) scrub()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, s, p.duration])
  function updateKeys(list: Key[], at?: number) {
    const sorted = [...new Map(list.map((k) => [k.at, k])).values()].sort((a, b) => a.at - b.at)
    edit({ keys: { ...clip.keys, [channel]: sorted } }, 'keys' + channel)
    if (at !== undefined) {
      setKey(sorted.findIndex((k) => k.at === at))
    }
  }
  function addKey() {
    const at = clamp(+(stage.current?.time ?? reading.time).toFixed(4), clip.start, clip.end)
    const value =
      key?.value ??
      (channel === 'Color'
        ? parseInt(p.tint.slice(1), 16)
        : channel === 'Camera Z'
          ? 4
          : ['Scale', 'Size', 'Opacity', 'Intensity', 'Zoom'].includes(channel)
            ? 1
            : 0)
    if (!s.enabled) seek(at)
    updateKeys([...keys, { at, value, ease: 'Smoothstep' }], at)
  }
  const options = [...Object.keys(assets), 'DOTIFY', 'مرحبا', 'Logo', ...Object.keys(geometryCatalog)]
  const add = (item: Track) => {
    if (p.tracks.length >= 32) {
      setStatus('32 track limit')
      return
    }
    patch({ tracks: [...p.tracks, item] })
    choose(p.tracks.length)
    setKey(0)
  }
  function move(delta: number) {
    const list = [...p.tracks]
    list.splice(selected, 1)
    list.splice(selected + delta, 0, clip)
    patch({ tracks: list })
    choose(selected + delta)
  }
  function pick(i: number) {
    const next = recipe(i)
    history.edit(() => next)
    choose(0)
    setKey(0)
    seek(next.scroll.enabled ? 0 : 2.2)
    setTab(
      simple
        ? 'Timing'
        : matchMedia('(max-width:720px)').matches
          ? ''
          : next.scroll.enabled
            ? 'Scroll'
            : next.pointer.mode === 'Off'
              ? 'Effects'
              : 'Pointer',
    )
    if (scroll.current) scroll.current.scrollTo(0, 0)
  }
  const scrollEdit = (change: Partial<typeof s>) => patch({ scroll: { ...s, ...change } })
  const snap = (t: number) => (p.snap ? Math.round(t * p.fps) / p.fps : t)
  const time = reading.time
  const sources = (
    <>
      <h3>Particle sources</h3>
      {select('Source A', a, options, (a) => patch({ a }))}
      {select('Source B', b, options, (b) => patch({ b }))}
      {!simple && (
        <>
          <p>
            Open Motion from a Studio source to capture it. Earlier captures stay available in both lists.
          </p>
          {number(
            'Particles',
            count,
            100,
            500000,
            (count) => patch({ count: Math.round(count) }, 'count'),
            100,
          )}
          {number('Seed', seed, 1, 99999, (seed) => patch({ seed }, 'seed'), 1)}
          {select('Matching', match, ['Spatial', 'Random', 'Index'], (match) => patch({ match }))}
        </>
      )}
      <h3>Motion presets</h3>
      <div className="mo-library">
        {recipes.map((name, i) => (
          <button key={name} aria-pressed={name === p.name} onClick={() => pick(i)}>
            <img src={'/studies/motion/' + i + '.webp'} alt="" loading="lazy" />
            {name}
          </button>
        ))}
      </div>
    </>
  )
  const properties = (
    <>
      {tab === 'Sources' && sources}
      {tab === 'Effects' && (
        <>
          <h3>Track {selected + 1}</h3>
          {select('Effect', clip.effect, [...effects, 'Morph', 'Transform'], (effect) => edit({ effect }))}
          {toggle('Enabled', clip.on, (on) => edit({ on }))}
          {number('Start (s)', clip.start, 0, clip.end - 0.01, (start) => edit({ start }, 'start'))}
          {number('End (s)', clip.end, clip.start + 0.01, p.duration, (end) => edit({ end }, 'end'))}
          {number('Move to', clip.start, 0, p.duration - (clip.end - clip.start), (start) => {
            const delta = start - clip.start
            edit(
              {
                start,
                end: clip.end + delta,
                keys: Object.fromEntries(
                  Object.entries(clip.keys).map(([name, list]) => [
                    name,
                    list.map((k) => ({ ...k, at: k.at + delta })),
                  ]),
                ),
              },
              'move',
            )
          })}
          <p>
            {clip.effect === 'Transform'
              ? 'Animate position, rotation, scale or camera in Keys.'
              : clip.effect === 'Morph'
                ? 'Interpolate A to B over this clip. Scrub to preview.'
                : 'Applies ' + clip.effect.toLowerCase() + ' to the incoming particles over this interval.'}
          </p>
          {clip.effect !== 'Transform' &&
            number('Intensity', clip.strength, 0, 3, (strength) => edit({ strength }, 'strength'))}
          {[
            14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 33, 34, 35, 37, 38, 39, 40,
            43,
          ].includes(effects.indexOf(clip.effect)) &&
            number('Cycles', clip.cycles, 1, 10, (cycles) => edit({ cycles }), 1)}
          {clip.effect === 'Morph' && (
            <>
              {select('Path', p.path, ['Straight', 'Arc', 'Spiral'], (path) => patch({ path }))}
              {number('Randomness', p.scatter, 0, 2, (scatter) => patch({ scatter }))}
              {number('Stagger', p.stagger, 0, 0.95, (stagger) => patch({ stagger }))}
              {toggle('Mix colors', p.colorMix, (colorMix) => patch({ colorMix }))}
              {toggle('Mix sizes', p.sizeMix, (sizeMix) => patch({ sizeMix }))}
              {toggle('Mix depth', p.depth, (depth) => patch({ depth }))}
              <button
                onClick={() => {
                  setChannel('Morph')
                  setTab('Keys')
                }}
              >
                Key morph progress
              </button>
            </>
          )}
          <div className="mo-actions">
            <button onClick={() => add(structuredClone(clip))}>Duplicate</button>
            <button
              disabled={p.tracks.length === 1}
              onClick={() => patch({ tracks: p.tracks.filter((_, i) => i !== selected) })}
            >
              Remove
            </button>
            <button disabled={!selected} onClick={() => move(-1)}>
              ↑ Up
            </button>
            <button disabled={selected === p.tracks.length - 1} onClick={() => move(1)}>
              ↓ Down
            </button>
          </div>
          <h3>Appearance</h3>
          <label>
            Tint
            <input type="color" value={p.tint} onChange={(e) => patch({ tint: e.target.value }, 'color')} />
          </label>
          {number('Point size', p.size, 0.1, 15, (size) => patch({ size }, 'size'), 0.1)}
        </>
      )}
      {tab === 'Keys' && (
        <>
          <h3>{clip.effect}</h3>
          {select('Property', channel, channels, (name) => {
            setChannel(name)
            setKey(0)
          })}
          <button onClick={addKey}>＋ Key at {time.toFixed(2)} s</button>
          <div className="mo-actions">
            {keys.map((k, i) => (
              <button
                key={k.at}
                aria-pressed={key === k}
                onClick={() => {
                  setKey(i)
                  if (!s.enabled) seek(k.at)
                }}
              >
                ◆ {k.at.toFixed(2)}
              </button>
            ))}
          </div>
          {key && (
            <>
              {number('Time', key.at, clip.start, clip.end, (at) =>
                updateKeys([...keys.filter((k) => k !== key), { ...key, at }], at),
              )}
              {channel === 'Color' ? (
                <label>
                  Color
                  <input
                    type="color"
                    value={'#' + key.value.toString(16).padStart(6, '0')}
                    onChange={(e) =>
                      updateKeys(
                        keys.map((k) =>
                          k === key ? { ...k, value: parseInt(e.target.value.slice(1), 16) } : k,
                        ),
                      )
                    }
                  />
                </label>
              ) : (
                number('Value', key.value, -720, 720, (value) =>
                  updateKeys(keys.map((k) => (k === key ? { ...k, value } : k))),
                )
              )}
              {select('Outgoing', key.ease, curves, (ease) =>
                updateKeys(keys.map((k) => (k === key ? { ...k, ease } : k))),
              )}
              <button
                onClick={() => {
                  const boundaries = [clip.start, ...keys.map((k) => k.at), clip.end]
                  const gaps = boundaries
                    .slice(1)
                    .map((end, i) => ({ end, width: end - boundaries[i]! }))
                    .sort((a, b) => b.width - a.width)
                  const at = gaps[0]!.end - gaps[0]!.width / 2
                  updateKeys([...keys, { ...key, at }], at)
                }}
              >
                Duplicate key
              </button>
              <button
                onClick={() => {
                  updateKeys(keys.filter((k) => k !== key))
                  setKey(0)
                }}
              >
                Delete key
              </button>
            </>
          )}
        </>
      )}
      {(tab === 'Keys' || tab === 'Effects') && (
        <>
          <h3>Interpolation</h3>
          {select('Clip easing', p.ease, curves, (ease) => patch({ ease }))}
          <svg viewBox="0 -40 200 180" aria-label="Easing preview">
            <path
              fill="none"
              stroke="var(--accent)"
              strokeWidth="3"
              d={Array.from(
                { length: 101 },
                (_, i) =>
                  (i ? 'L' : 'M') +
                  2 * i +
                  ' ' +
                  (100 - 100 * ease(tab === 'Keys' && key ? key.ease : p.ease, i / 100, p.bezier)),
              ).join(' ')}
            />
          </svg>
          {(p.ease === 'Custom Bézier' || key?.ease === 'Custom Bézier') &&
            p.bezier.map((v, i) => (
              <div key={i}>
                {number(['X1', 'Y1', 'X2', 'Y2'][i]!, v, i % 2 ? -1 : 0, i % 2 ? 2 : 1, (n) =>
                  patch({ bezier: p.bezier.map((x, j) => (i === j ? n : x)) }),
                )}
              </div>
            ))}
        </>
      )}
      {tab === 'Camera' && (
        <>
          {select('Projection', p.projection, ['Perspective', 'Orthographic'], (projection) =>
            patch({ projection }),
          )}
          <h3>Add camera path</h3>
          {Object.entries(cameraMoves).map(([name, entries]) => (
            <button
              key={name}
              onClick={() => {
                const item = { ...track('Transform'), end: p.duration }
                for (const [channel, a, b] of entries)
                  item.keys[channel] = [
                    { at: 0, value: a, ease: 'Smoothstep' },
                    { at: p.duration, value: b, ease: 'Linear' },
                  ]
                add(item)
                setChannel(entries[0]![0])
                setTab('Keys')
              }}
            >
              {name}
            </button>
          ))}
        </>
      )}
      {tab === 'Pointer' && (
        <>
          {select('Interaction', ptr.mode, interactions, (mode) => patch({ pointer: { ...ptr, mode } }))}
          {ptr.mode !== 'Off' &&
            (['radius', 'force', 'falloff', 'recovery', 'damping', 'intensity', 'direction'] as const).map(
              (k) =>
                k === 'direction' && ptr.mode !== 'Displace' ? null : (
                  <div key={k}>
                    {number(k, ptr[k], k === 'direction' ? 0 : 0.01, 10, (v) =>
                      patch({ pointer: { ...ptr, [k]: v } }, k),
                    )}
                  </div>
                ),
            )}
          <p>Touch or move over the artwork. Live gestures are temporary.</p>
        </>
      )}
      {tab === 'Scroll' && (
        <>
          {toggle('Scroll Motion', s.enabled, (enabled) => scrollEdit({ enabled }))}
          {toggle('Pin viewport', s.pin, (pin) => scrollEdit({ pin }))}
          {toggle('Horizontal', s.horizontal, (horizontal) => scrollEdit({ horizontal }))}
          {toggle('Reverse', s.reverse, (reverse) => scrollEdit({ reverse }))}
          {toggle('Phone preview', mobile, setMobile)}
          {number('Distance · px', s.distance, 300, 12000, (distance) => scrollEdit({ distance }), 100)}
          {number('Start %', s.start, 0, s.end - 1, (start) => scrollEdit({ start }), 1)}
          {number('End %', s.end, s.start + 1, 100, (end) => scrollEdit({ end }), 1)}
          {number('Smooth · s', s.smooth, 0, 2, (smooth) => scrollEdit({ smooth }))}
          {number('Offset', s.offset, -1, 1, (offset) => scrollEdit({ offset }))}
          {number('Snap divisions', s.steps, 0, 30, (steps) => scrollEdit({ steps: Math.round(steps) }), 1)}
        </>
      )}
      {tab === 'Timing' && (
        <>
          {simple && (
            <>
              <h3>{p.name}</h3>
              {number('Intensity', clip.strength, 0, 3, (strength) => edit({ strength }, 'strength'))}
            </>
          )}
          {number('Duration · s', p.duration, 1, 120, (duration) => {
            const factor = duration / p.duration
            patch({
              duration,
              from: p.from * factor,
              to: p.to * factor,
              tracks: p.tracks.map((t) => ({
                ...t,
                start: t.start * factor,
                end: t.end * factor,
                keys: Object.fromEntries(
                  Object.entries(t.keys).map(([name, list]) => [
                    name,
                    list.map((k) => ({ ...k, at: k.at * factor })),
                  ]),
                ),
              })),
            })
          })}
          {select('Loop', p.loop, ['Once', 'Infinite', 'Ping-pong', 'Repeat', 'Region'], (loop) =>
            patch({ loop }),
          )}
          {p.loop === 'Repeat' && number('Plays', p.repeat, 1, 100, (repeat) => patch({ repeat }), 1)}
          {p.loop === 'Region' && (
            <>
              {number('From', p.from, 0, p.to - 0.1, (from) => patch({ from }))}
              {number('To', p.to, p.from + 0.1, p.duration, (to) => patch({ to }))}
            </>
          )}
          {!simple && select('FPS', String(p.fps), ['24', '30', '60'], (v) => patch({ fps: +v }))}
          {select('Speed', String(p.speed), ['0.25', '0.5', '0.75', '1', '1.5', '2'], (v) =>
            patch({ speed: +v }),
          )}
          {simple && !s.enabled && select('Direction', direction, ['Forward', 'Reverse'], direct)}
          {!simple && (
            <>
              {toggle('Snap to frames', p.snap, (snap) => patch({ snap }))}
              <button
                onClick={() => {
                  patch({ tracks: [{ ...track('Transform'), end: p.duration }] })
                  choose(0)
                  seek(0)
                }}
              >
                Reset tracks
              </button>
            </>
          )}
        </>
      )}
    </>
  )
  return (
    <dialog
      ref={dialog}
      className="motion"
      aria-label="Motion Studio"
      onCancel={close}
      onKeyDown={(e) => {
        e.stopPropagation()
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
          e.preventDefault()
          if (e.shiftKey) history.redo()
          else history.undo()
        }
        if (e.key === 'Escape' && focus) {
          e.preventDefault()
          setFocus(false)
        }
      }}
    >
      {active && (
        <div
          style={{ '--inspector': width + 'px' } as CSSProperties}
          className={
            'mo-grid' +
            (focus ? ' mo-focus' : '') +
            (fold || simple ? ' mo-fold' : '') +
            (simple ? ' simple' : '') +
            (tall ? ' tall' : '')
          }
        >
          <header>
            <button onClick={close}>← Studio</button>
            <strong>Motion</strong>
            <span>{p.name}</span>
            <div className="mo-level">
              {['Simple', 'Advanced'].map((level, i) => (
                <button
                  key={level}
                  aria-pressed={simple === (i === 0)}
                  onClick={() => {
                    setSimple(!i)
                    setTab(i ? 'Effects' : 'Timing')
                    expand(false)
                  }}
                >
                  {level}
                </button>
              ))}
            </div>
            <button aria-label="Undo motion" disabled={!history.canUndo} onClick={history.undo}>
              <Undo2 />
            </button>
            <button aria-label="Redo motion" disabled={!history.canRedo} onClick={history.redo}>
              <Redo2 />
            </button>
            <ExportButton workspace="Motion" disabled={!!status} getInput={() => stage.current!.snapshot()} />
            <ThemeButton {...theme} />
          </header>
          <aside className="mo-left">{sources}</aside>
          <div className={'mo-center' + (mobile && s.enabled ? ' mo-phone' : '')}>
            <div
              className="mo-scroll"
              ref={scroll}
              onScroll={() => {
                if (s.enabled) scrub()
              }}
              tabIndex={0}
            >
              <div
                style={{
                  height: s.enabled && !s.horizontal ? 'calc(100% + ' + s.distance + 'px)' : '100%',
                  width: s.enabled && s.horizontal ? 'calc(100% + ' + s.distance + 'px)' : '100%',
                }}
              >
                <div
                  className="mo-view"
                  style={{
                    position: s.enabled && !s.pin ? 'relative' : 'sticky',
                    touchAction: s.enabled ? 'auto' : 'none',
                  }}
                  onPointerMove={(e) => {
                    const box = e.currentTarget.getBoundingClientRect()
                    stage.current?.input(
                      ((e.clientX - box.left) * 2) / box.width - 1,
                      1 - ((e.clientY - box.top) * 2) / box.height,
                      false,
                    )
                  }}
                  onPointerDown={(e) => {
                    const box = e.currentTarget.getBoundingClientRect()
                    stage.current?.input(
                      ((e.clientX - box.left) * 2) / box.width - 1,
                      1 - ((e.clientY - box.top) * 2) / box.height,
                      true,
                    )
                  }}
                  onPointerCancel={() => stage.current?.input(0, 0, false, true)}
                  onPointerLeave={() => stage.current?.input(0, 0, false, true)}
                  onPointerUp={() => stage.current?.input(0, 0, false, true)}
                >
                  <canvas ref={gpu} />
                  <canvas ref={cpu} hidden />
                </div>
              </div>
            </div>
            <div className="mo-read">
              {status ||
                reading.backend +
                  ' · ' +
                  reading.limit.toLocaleString() +
                  ' pts · ' +
                  (reading.playing ? reading.fps : 'Idle') +
                  ' / ' +
                  p.fps +
                  ' FPS'}
            </div>
            <button className="mo-expand" aria-label="Fullscreen motion" onClick={() => setFocus(!focus)}>
              <Maximize />
            </button>
            {s.enabled && (
              <div className="mo-progress">
                Scroll {s.horizontal ? '→' : '↓'} · {((100 * time) / p.duration).toFixed(1)}% ·{' '}
                <output
                  ref={(node) => {
                    if (node)
                      node.textContent =
                        String(
                          Math.round(
                            (s.horizontal ? scroll.current?.scrollLeft : scroll.current?.scrollTop) ?? 0,
                          ),
                        ) + ' px'
                  }}
                />
              </div>
            )}
          </div>
          <aside className="mo-right">
            <input
              title="Inspector width"
              className="mo-resize"
              aria-label="Inspector width"
              type="range"
              min={250}
              max={430}
              value={width}
              onChange={(e) => setWidth(+e.target.value)}
            />
            <nav>
              {(simple ? ['Sources', 'Timing'] : modes).map((name) => (
                <button
                  key={name}
                  aria-pressed={tab === name}
                  onClick={() => {
                    setTab(tab === name ? '' : name)
                    expand(false)
                  }}
                >
                  {simple && name === 'Sources' ? 'Presets & sources' : name}
                </button>
              ))}
            </nav>
            {tab && (
              <div className="mo-fields" key={tab} data-panel={tab}>
                <div className="mo-handle">
                  <button onClick={() => expand(!tall)}>{tall ? 'Reduce panel' : 'Expand panel'}</button>
                  <button onClick={() => setTab('')}>Close</button>
                </div>
                {properties}
              </div>
            )}
          </aside>
          <footer>
            <div className="mo-bar">
              {!simple && (
                <button
                  aria-label="Collapse timeline"
                  onClick={() => {
                    if (tab && matchMedia('(max-width:1000px),(max-height:500px)').matches) {
                      setTab('')
                      setFold(false)
                    } else setFold(!fold)
                  }}
                >
                  {fold ? '▴' : '▾'}
                </button>
              )}
              {!s.enabled ? (
                <>
                  <button aria-label="Beginning" onClick={() => seek(0)}>
                    <SkipBack />
                  </button>
                  <button
                    aria-label="Previous frame"
                    onClick={() => seek((stage.current?.time ?? time) - 1 / p.fps)}
                  >
                    <StepBack />
                  </button>
                  <button aria-label="Reverse" onClick={() => stage.current?.play(-1)}>
                    <Rewind />
                  </button>
                  <button
                    className="mo-play"
                    aria-label={reading.playing ? 'Pause' : 'Play'}
                    onClick={() => {
                      const engine = stage.current!
                      if (engine.playing) seek(engine.time)
                      else engine.play(simple && direction === 'Reverse' ? -1 : 1)
                    }}
                  >
                    {reading.playing ? <Pause /> : <Play />}
                  </button>
                  <button aria-label="Stop" onClick={() => seek(0)}>
                    <Square />
                  </button>
                  <button
                    aria-label="Next frame"
                    onClick={() => seek((stage.current?.time ?? time) + 1 / p.fps)}
                  >
                    <StepForward />
                  </button>
                  <button aria-label="End" onClick={() => seek(p.duration)}>
                    <SkipForward />
                  </button>
                  <button
                    aria-label="Restart"
                    onClick={() => {
                      seek(0)
                      stage.current?.play(1)
                    }}
                  >
                    <RotateCcw />
                  </button>
                </>
              ) : (
                <button onClick={() => scrollEdit({ enabled: false })}>Exit Scroll Motion</button>
              )}
              <output>
                {time.toFixed(3)} / {p.duration.toFixed(2)} s
              </output>
              {simple ? (
                !s.enabled && (
                  <input
                    type="range"
                    min={0}
                    max={p.duration}
                    step={1 / p.fps}
                    value={time}
                    aria-label="Seek"
                    onChange={(e) => seek(+e.target.value)}
                  />
                )
              ) : (
                <>
                  <button
                    onClick={() => {
                      add({ ...track('Horizontal Wave'), end: p.duration })
                      setTab('Effects')
                    }}
                  >
                    ＋ Track
                  </button>
                  <button onClick={() => setZoom(Math.max(1, zoom - 1))}>−</button>
                  <span>{zoom}×</span>
                  <button onClick={() => setZoom(Math.min(10, zoom + 1))}>＋</button>
                </>
              )}
            </div>
            {!fold && !simple && (
              <div className="mo-timeline">
                <div
                  style={
                    { width: zoom * 100 + '%', '--head': (100 * time) / p.duration + '%' } as CSSProperties
                  }
                >
                  <div className="mo-ruler">
                    {Array.from({ length: 11 }, (_, i) => (
                      <span key={i}>{+((p.duration * i) / 10).toFixed(2)}</span>
                    ))}
                  </div>
                  <input
                    type="range"
                    aria-label="Playhead"
                    disabled={s.enabled}
                    min={0}
                    max={p.duration}
                    step={p.snap ? 1 / p.fps : 0.001}
                    value={time}
                    onChange={(e) => seek(snap(+e.target.value))}
                  />
                  {p.loop === 'Region' && (
                    <div
                      className="mo-region"
                      style={{
                        left: (p.from * 100) / p.duration + '%',
                        width: ((p.to - p.from) * 100) / p.duration + '%',
                      }}
                    />
                  )}
                  {p.tracks.map((t, i) => (
                    <div className="mo-lane" key={i}>
                      <button
                        aria-pressed={selected === i}
                        style={{
                          marginLeft: (t.start * 100) / p.duration + '%',
                          width: (100 * (t.end - t.start)) / p.duration + '%',
                          opacity: t.on ? 1 : 0.45,
                        }}
                        onClick={() => {
                          choose(i)
                          setTab('Effects')
                          setKey(0)
                        }}
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId)
                          e.currentTarget.dataset.origin = String(e.clientX)
                          e.currentTarget.dataset.start = String(t.start)
                        }}
                        onPointerMove={(e) => {
                          if (!e.currentTarget.hasPointerCapture(e.pointerId) || !e.buttons) return
                          const dx = e.clientX - Number(e.currentTarget.dataset.origin)
                          const start = clamp(
                            snap(
                              Number(e.currentTarget.dataset.start) +
                                (dx * p.duration) / e.currentTarget.parentElement!.clientWidth,
                            ),
                            0,
                            p.duration - t.end + t.start,
                          )
                          const delta = start - t.start
                          patch(
                            {
                              tracks: p.tracks.map((v, j) =>
                                i === j
                                  ? {
                                      ...v,
                                      start,
                                      end: v.end + delta,
                                      keys: Object.fromEntries(
                                        Object.entries(v.keys).map(([k, list]) => [
                                          k,
                                          list.map((key) => ({ ...key, at: key.at + delta })),
                                        ]),
                                      ),
                                    }
                                  : v,
                              ),
                            },
                            'drag' + i,
                          )
                        }}
                      >
                        {t.effect} · {Object.keys(t.keys).join(', ')}
                      </button>
                      {Object.entries(t.keys).flatMap(([name, list]) =>
                        list.map((key, j) => (
                          <button
                            key={name + j}
                            className="mo-marker"
                            title={name + ' ' + key.at}
                            style={{ left: (key.at * 100) / p.duration + '%' }}
                            onClick={() => {
                              choose(i)
                              setChannel(name)
                              setKey(j)
                              setTab('Keys')
                              if (!s.enabled) seek(key.at)
                            }}
                          >
                            ◆
                          </button>
                        )),
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </footer>
        </div>
      )}
    </dialog>
  )
}
