import { useState, useRef, useEffect, useMemo } from 'react'
import { prepare } from './prepare'
import { draw } from './render'
import { media, request, supported } from './media'
import { groups, info, initial, validate, capabilities } from './settings'
import { Code, download, type Package } from './Code'
import type { Input, Options, Scene } from './scene'
import './export.css'

const dimensions = [
  '512 × 512',
  '1080 × 1080',
  '1920 × 1080',
  '2560 × 1440',
  '3840 × 2160',
  '1080 × 1920',
  '2160 × 2160',
  '1080 × 1350',
]
export default function Dialog({ input, close }: { input: Input | Scene; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    job = useRef<AbortController | null>(null)
  const [imported, markImported] = useState(false)
  const [scene, setScene] = useState(() => ('version' in input ? input : prepare(input))),
    [caps] = useState(capabilities)
  const [format, setFormat] = useState('PNG'),
    [options, set] = useState(() => initial(scene, 'PNG'))
  const [lock, ratio] = useState(0),
    [level, quality] = useState('Standard')
  const [progress, report] = useState<number | null>(null),
    [message, say] = useState(''),
    [codec, detected] = useState('')
  const [file, save] = useState<{ blob: Blob; name: string; pkg?: Package }>()
  const category = groups.findIndex((row) => row.includes(format))
  const anim = category === 1,
    cloud = category === 2,
    dev = category === 3,
    project = category === 4,
    video = ['WebM', 'MP4'].includes(format),
    gif = format === 'GIF',
    svg = format === 'SVG',
    seq = format === 'Sequence',
    busy = progress !== null
  const p = scene.project
  const o = useMemo(
    () => ({ ...options, width: options.width * options.scale, height: options.height * options.scale }),
    [options],
  )
  const issue =
    validate(o, scene, format) ||
    (!caps.download
      ? 'Blob downloads unavailable. Try a current desktop browser.'
      : !caps.canvas && !cloud && !project && !dev
        ? 'Canvas encoding unavailable. Try point data.'
        : format === 'WebP' && !caps.webp
          ? 'WebP encoding unavailable. Try PNG.'
          : (anim || format === 'GSAP') && !p
            ? 'Open Motion Studio to add a timeline.'
            : video && codec !== 'yes'
              ? codec === 'no'
                ? 'Codec unavailable at these settings. Try PNG sequence.'
                : 'Checking encoder…'
              : '')
  const frames = Math.ceil((o.end - o.start) * o.fps - 1e-9) * (video ? o.loops : 1)
  useEffect(() => {
    const modal = dialog.current!
    modal.showModal()
    return () => {
      job.current?.abort()
      modal.close()
    }
  }, [])
  useEffect(() => {
    if (!video) return
    let active = true
    void supported(format, o).then((result) => {
      if (active) detected(result ? 'yes' : 'no')
    })
    return () => {
      active = false
    }
  }, [video, format, o])
  useEffect(() => {
    const c = canvas.current
    if (!c) return
    if (validate(o, scene, format)) {
      c.width = 1
      c.height = 1
      return
    }
    const id = requestAnimationFrame(() => {
      const scale = Math.min(560 / o.width, 480 / o.height)
      c.width = Math.max(1, Math.round(o.width * scale))
      c.height = Math.max(1, Math.round(o.height * scale))
      draw(
        c,
        scene,
        { ...o, count: scene.kind === 'Planar' ? o.count : Math.min(25000, o.count) },
        anim ? o.start : o.time,
      )
    })
    return () => cancelAnimationFrame(id)
  }, [scene, o, format, anim])
  function reset(f: string, s = scene) {
    setFormat(f)
    set(initial(s, f))
    save(undefined)
    say('')
    detected('')
    ratio(0)
    quality(f === 'GIF' ? 'Draft' : 'Standard')
  }
  function update(patch: Partial<Options>, preset = 'Custom') {
    save(undefined)
    say('')
    quality(preset)
    set({ ...options, ...patch })
  }
  function cancel() {
    if (job.current) {
      job.current.abort()
      say('Cancelled. Your artwork is unchanged.')
    } else close()
  }
  async function run(importFile?: File) {
    const controller = new AbortController(),
      signal = controller.signal
    job.current = controller
    report(0)
    say('')
    save(undefined)
    let worker: Worker | undefined
    try {
      await new Promise((resolve) => setTimeout(resolve, 20))
      signal.throwIfAborted()
      let blob: Blob,
        pkg: Package | undefined,
        ext = format.toLowerCase()
      if (importFile || cloud || project || svg) {
        worker = new Worker(new URL('./files.worker.ts', import.meta.url), { type: 'module' })
        if (importFile) {
          if (importFile.size > 48 * 1024 * 1024) throw Error('Project exceeds 48 MiB.')
          const loaded = await request<Scene>(worker, { text: await importFile.text() }, signal)
          markImported(true)
          setScene(loaded)
          reset('DOTIFY', loaded)
          say('Imported ' + loaded.kind + ' project. Choose an export format.')
          return
        }
        const result = await request<BlobPart>(
          worker,
          { scene: { ...scene, time: o.time }, o, format },
          signal,
        )
        blob = new Blob([result], {
          type: svg
            ? 'image/svg+xml'
            : project || format === 'JSON'
              ? 'application/json'
              : format === 'GLB'
                ? 'model/gltf-binary'
                : 'application/octet-stream',
        })
      } else if (dev) {
        worker = new Worker(new URL('./code.worker.ts', import.meta.url), { type: 'module' })
        const result = await request<{ pkg: Package; blob: Blob }>(
          worker,
          { scene, o, format },
          signal,
          [],
          report,
        )
        pkg = result.pkg
        blob = result.blob
        if (format !== 'HTML') ext = 'zip'
      } else {
        if (seq) ext = 'zip'
        blob = await media(scene, o, format, signal, report)
      }
      signal.throwIfAborted()
      save({ blob, name: o.name + '.' + ext, pkg })
    } catch (e) {
      if (!signal.aborted) say(e instanceof Error ? e.message : String(e))
    } finally {
      worker?.terminate()
      job.current = null
      report(null)
    }
  }
  function field(k: keyof Options, title: string, min = 0, max = 8192, step: number | 'any' = 1) {
    const value = options[k],
      toggle = typeof value === 'boolean'
    return (
      <label>
        {title}
        <input
          data-field={title}
          aria-label={title}
          type={
            toggle
              ? 'checkbox'
              : typeof value === 'number'
                ? 'number'
                : k === 'background' || k === 'second'
                  ? 'color'
                  : 'text'
          }
          min={min}
          max={max}
          step={step}
          required={!toggle}
          checked={toggle ? value : undefined}
          value={toggle ? undefined : value}
          onChange={(e) => {
            const next = +e.target.value
            if (lock && k === 'width') update({ width: next, height: Math.round(next / lock) })
            else if (lock && k === 'height') update({ height: next, width: Math.round(next * lock) })
            else
              update({ [k]: toggle ? e.target.checked : typeof value === 'number' ? next : e.target.value })
          }}
        />
      </label>
    )
  }
  function select(k: keyof Options, label: string, list: (number | string)[]) {
    return (
      <label>
        {label}
        <select
          aria-label={label}
          value={String(options[k])}
          onChange={(e) => update({ [k]: typeof options[k] === 'number' ? +e.target.value : e.target.value })}
        >
          {list.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
    )
  }
  const size = (o.width * o.height * 4) / 1e6
  return (
    <dialog
      className="ex"
      ref={dialog}
      aria-label="Export studio"
      onKeyDown={(e) => e.stopPropagation()}
      onCancel={(e) => {
        e.preventDefault()
        cancel()
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!busy && !issue) void run()
        }}
      >
        <header>
          <h2>Export</h2>
          <div className="ex-steps">
            <b>01 Format</b> / <b>02 Quality</b> / <b>03 Export</b>
          </div>
          <span>
            {scene.kind} / {scene.a.sizes.length.toLocaleString()} particles
          </span>
          <button type="button" onClick={cancel} aria-label="Close export">
            ×
          </button>
        </header>
        <nav>
          {groups.map((row, i) => (
            <button
              key={i}
              disabled={busy}
              type="button"
              aria-pressed={category === i}
              onClick={() => reset(row[1]!)}
            >
              {row[0]}
            </button>
          ))}
        </nav>
        <main>
          <section>
            <div className="ex-preview">
              <canvas ref={canvas} aria-label="Export preview" hidden={!!file?.pkg} />
              {file?.pkg && (
                <iframe
                  title="Isolated Canvas playback"
                  sandbox="allow-scripts"
                  srcDoc={file.pkg.html.replace(
                    '</head>',
                    '<style>body{background:transparent}main{max-width:min(100%, ' +
                      (o.width / o.height) * 100 +
                      'vh)}</style></head>',
                  )}
                />
              )}
            </div>
            <p>
              {file?.pkg
                ? 'Isolated Canvas reference · installed packages use their own framework'
                : cloud
                  ? 'Camera reference · exports points, no mesh'
                  : project
                    ? 'Embedded particle sources'
                    : o.width +
                      ' × ' +
                      o.height +
                      ' px · ' +
                      (anim ? frames + ' frames · ' : '') +
                      (video
                        ? '≈ ' + (((frames / o.fps) * o.mbps) / 8).toFixed(1) + ' MB'
                        : size.toFixed(1) + ' MB raw / frame')}
            </p>
            {!file && scene.kind !== 'Planar' && o.count > 25000 && (
              <p>Preview shows 25,000 points. Export uses your selected count.</p>
            )}
            {file?.pkg && <Code pkg={file.pkg} />}
          </section>
          <fieldset disabled={busy}>
            <nav>
              {groups[category]!.slice(1).map((f) => (
                <button key={f} type="button" aria-pressed={format === f} onClick={() => reset(f)}>
                  {f === 'Sequence' ? 'PNG sequence' : f === 'DOTIFY' ? '.dotify' : f}
                </button>
              ))}
            </nav>
            <p>{info[format]}</p>
            {project ? (
              <>
                <label className="ex-import">
                  Import .dotify
                  <input
                    type="file"
                    accept=".dotify"
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (f) void run(f)
                      e.target.value = ''
                    }}
                  />
                </label>
                {imported && p && input.kind === 'Motion' && (
                  <button
                    type="button"
                    onClick={() => {
                      window.dispatchEvent(new CustomEvent('dotify-import-motion', { detail: scene }))
                      close()
                    }}
                  >
                    Edit imported timeline
                  </button>
                )}
              </>
            ) : (
              <>
                <label>
                  Quality
                  <select
                    aria-label="Quality"
                    value={level}
                    onChange={(e) => {
                      const i = e.target.selectedIndex
                      ratio(0)
                      if (i === 4) {
                        quality('Custom')
                        return
                      }
                      update(
                        {
                          width: [512, 1080, 1920, 3840][i]!,
                          height: [512, 1080, 1080, 2160][i]!,
                          scale: 1,
                          quality: [0.7, 0.92, 0.96, 1][i]!,
                          fps: [12, 24, 30, 60][i]!,
                          precision: [2, 4, 6, 8][i]!,
                          mbps: [3, 8, 18, 40][i]!,
                        },
                        e.target.value,
                      )
                    }}
                  >
                    {['Draft', 'Standard', 'High', 'Ultra', 'Custom'].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
                {!cloud && (
                  <>
                    <label>
                      Resolution
                      <select
                        aria-label="Resolution"
                        value={
                          dimensions.includes(options.width + ' × ' + options.height)
                            ? options.width + ' × ' + options.height
                            : 'Custom'
                        }
                        onChange={(e) => {
                          const [width, height] = e.target.value.split(' × ').map(Number)
                          if (width && height) {
                            ratio(0)
                            update({ width, height })
                          } else
                            dialog.current?.querySelector<HTMLInputElement>('[data-field=Width]')?.focus()
                        }}
                      >
                        {[...dimensions, 'Custom'].map((v) => (
                          <option key={v}>{v}</option>
                        ))}
                      </select>
                    </label>
                    <div className="ex-pair">
                      {field('width', 'Width', 1)}
                      {field('height', 'Height', 1)}
                    </div>
                    {select(
                      'mode',
                      'Background',
                      video || format === 'JPEG'
                        ? ['Solid', 'Gradient']
                        : ['Solid', 'Transparent', 'Gradient'],
                    )}
                    {o.mode !== 'Transparent' && field('background', 'Color')}
                    {o.mode === 'Gradient' && field('second', 'Gradient end')}
                  </>
                )}
                {p && !anim && field('time', 'Timestamp (s)', 0, p.duration, 'any')}
                {anim && p && (
                  <>
                    <div className="ex-pair">
                      {field('start', 'Start (s)', 0, o.end - 0.001, 'any')}
                      {field('end', 'End (s)', o.start + 0.001, p.duration, 'any')}
                    </div>
                    {select('fps', 'Frames / second', [6, 12, 15, 24, 30, 60])}
                    {video && field('mbps', 'Bitrate (Mbps)', 1, 100)}
                    {!seq && field('loops', gif ? 'Plays (0 infinite)' : 'Plays', gif ? 0 : 1, 100)}
                    <p>
                      {(o.end - o.start).toFixed(2)} s per pass · timeline sampled forward, end exclusive.
                      Scroll becomes time. Live gestures excluded.
                    </p>
                    {seq && size * frames > 128 && (
                      <p>Large sequence · {(size * frames).toFixed(0)} MB before PNG compression.</p>
                    )}
                  </>
                )}
                {(cloud || svg || dev) && field('count', 'Particles', 1, scene.a.sizes.length)}
                {svg && o.count > 25000 && (
                  <p>
                    Complex SVG · roughly {Math.round(o.count * 0.00015)} MB. Consider reducing particles.
                  </p>
                )}
                {dev && (
                  <>
                    {field('name', 'Project name')}
                    {format.startsWith('React') && field('component', 'Component')}
                    {field('selector', 'Container ID')}
                    <p>
                      Export to preview the Canvas player and inspect files.{' '}
                      {format !== 'HTML' && 'Node 24 · npm install → npm run dev'}
                    </p>
                  </>
                )}
                <details>
                  <summary>Advanced settings</summary>
                  {!cloud && (
                    <>
                      <label>
                        Lock aspect ratio
                        <input
                          type="checkbox"
                          checked={!!lock}
                          onChange={(e) => ratio(e.target.checked ? options.width / options.height : 0)}
                        />
                      </label>
                      {select('scale', 'Multiplier', [1, 2, 3, 4])}
                      {field('padding', 'Padding (%)', 0, 49)}
                      {select('fit', 'Framing', ['Fit', 'Fill'])}
                      {format !== 'Three.js' &&
                        select('shape', 'Marks', ['Source', 'Circle', 'Square', 'Ring', 'Cross', 'Diamond'])}
                      {['JPEG', 'WebP'].includes(format) &&
                        field('quality', 'Compression quality', 0.01, 1, 0.01)}
                    </>
                  )}
                  {(svg || (cloud && format !== 'GLB')) && field('precision', 'Decimal places', 1, 8)}
                  {svg && field('group', 'Group by paint')}
                  {cloud && (
                    <>
                      {p && field('original', 'Original positions')}
                      {field('center', 'Center bounds')}
                      {field('units', 'Scale', 0.0001, 10000, 'any')}
                      {select('axis', 'Orientation', ['Y up', 'Z up'])}
                    </>
                  )}
                  {gif && (
                    <>
                      {select('palette', 'Palette', [16, 32, 64, 128, 256])}
                      {field('dither', 'Dither')}
                    </>
                  )}
                  {seq && (
                    <>
                      {field('prefix', 'Prefix')}
                      {field('digits', 'Number padding', 1, 10)}
                      {field('first', 'First number', 0, 999999)}
                    </>
                  )}
                  {dev && (
                    <>
                      {field('fullscreen', 'Fullscreen')}
                      {field('responsive', 'Responsive')}
                      {field('dpr', 'Maximum DPR', 1, 4)}
                      {p && field('adaptive', 'Adaptive quality')}
                      {(p || scene.matrix) && field('camera', 'Drag to orbit')}
                      {o.scroll && (
                        <>
                          {field('distance', 'Scroll range (px)', 300, 12000)}
                          {field('pin', 'Pin artwork')}
                          {format === 'GSAP' && field('scrub', 'Scrub (s)', 0, 2, 'any')}
                        </>
                      )}
                      {p && (
                        <>
                          {format !== 'GSAP' && field('scroll', 'Scroll progress')}
                          {!o.scroll && (
                            <>
                              {select('loop', 'Loop', [
                                'Timeline',
                                'Once',
                                'Infinite',
                                'Ping-pong',
                                'Repeat',
                                'Region',
                              ])}
                              {field('autoplay', 'Autoplay')}
                              {field('controls', 'Playback controls')}
                            </>
                          )}
                          {field('interactive', 'Use Motion pointer')}
                          {field('reduce', 'Respect reduced motion')}
                          <p>
                            Starts with the timeline camera and pointer effect. Scroll integrations use the
                            vertical page axis.
                          </p>
                        </>
                      )}
                    </>
                  )}
                </details>
              </>
            )}
            <details>
              <summary>Compatibility</summary>
              <p>
                Local processing · GPU glow, custom shaders, grids and overlays excluded. Complex marks use
                circles. WebGL 2 limit {caps.size || 'unavailable'} px. Recorder MIME support{' '}
                {caps.record || 'none'}. Video uses offline WebCodecs only.
              </p>
            </details>
          </fieldset>
        </main>
        <footer>
          {busy ? (
            <label>
              Working {Math.floor(progress * 100)}% <progress max={1} value={progress || undefined} />
            </label>
          ) : (
            <button type="button" onClick={() => reset(format)}>
              Reset settings
            </button>
          )}
          <span role="status">
            {message || issue || (file ? (file.blob.size / 1e6).toFixed(2) + ' MB ready' : '')}
          </span>
          <button type="button" onClick={cancel}>
            Cancel
          </button>
          {file ? (
            <button type="button" className="ex-go" onClick={() => download(file.blob, file.name)}>
              Download
            </button>
          ) : (
            <button className="ex-go" disabled={busy || !!issue}>
              Export
            </button>
          )}
        </footer>
      </form>
    </dialog>
  )
}
