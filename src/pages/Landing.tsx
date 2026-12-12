import { useEffect, useRef } from 'react'
import { ArrowUpRight, LockKeyhole } from 'lucide-react'
import { DisplaySwitch, ImageInput, ImagePreview, useImageTools } from '../editor/ImageTools'
import { modes, type Settings } from '../engines/image'
import { continueInStudio } from '../editor/transfer'
import { creativePresets } from '../presets/creative'
import { Showroom, Sequence } from '../art/Showroom'
import { Study } from '../art/Study'
import { HeroFrames } from './HeroFrames'
import './landing.css'

const studies = [
  ['portrait', 'Grace Hopper', 'Detailed Portrait', 'portrait.jpg'],
  ['automotive', 'Night drive', 'Fine Color Dots', 'studies/automotive.svg'],
  ['astronaut', 'Orbital portrait', 'Cinematic Contrast', 'astronaut.png'],
  ['architecture', 'Concrete study', 'Edge Illustration', 'studies/architecture.svg'],
  ['geometry', 'Folded plane', 'Orange Accent', 'studies/geometry.svg'],
  ['wordmark', 'Dotify type study', 'Soft Halftone', 'studies/wordmark.svg'],
  ['organic', 'Growth pattern', 'Fine Stippling', 'studies/organic.svg'],
  ['color', 'Chromatic overlap', 'Color Particles', 'studies/color.svg'],
] as const

export default function Landing() {
  const tools = useImageTools()
  const demo = useRef<HTMLDivElement>(null)
  const start = useRef(tools.open)
  const optedIn = useRef(false)
  useEffect(() => {
    const node = demo.current!
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        observer.disconnect()
        if (!optedIn.current) void start.current('astronaut.png')
      },
      { rootMargin: '120px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  function open(input: File | string) {
    optedIn.current = true
    return tools.open(input)
  }
  return (
    <main id="main-content">
      <HeroFrames />
      <section className="site-width landing-section" id="work">
        <header className="section-heading">
          <div>
            <h2>The conversion lab.</h2>
            <p>Choose a source, change the dots and compare the result.</p>
          </div>
          <DisplaySwitch tools={tools} />
        </header>
        <div
          ref={demo}
          className="demo-workspace"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            const file = e.dataTransfer.files[0]
            if (file) void open(file)
          }}
        >
          <div className="demo-canvas">
            <ImagePreview tools={tools} zoom={1} />
            {!tools.source && (
              <div className="demo-empty">
                {tools.loading ? 'Reading image…' : 'Choose an image to begin'}
              </div>
            )}
          </div>
          <div className="demo-controls">
            <ImageInput tools={tools} open={open} showStyles={false} />
            <label>
              Particle style
              <select
                value={tools.settings.mode}
                onChange={(e) => tools.edit({ mode: e.target.value as Settings['mode'] })}
              >
                {modes.map((mode) => (
                  <option key={mode}>{mode}</option>
                ))}
              </select>
            </label>
            <label className="demo-density">
              Density <output>{tools.settings.density}%</output>
              <input
                aria-label="Demo density"
                type="range"
                min={1}
                max={100}
                value={tools.settings.density}
                onChange={(e) => tools.edit({ density: +e.target.value }, 'density')}
              />
            </label>
            <label>
              Ink
              <input
                type="color"
                value={tools.settings.foreground}
                onChange={(e) => tools.edit({ foreground: e.target.value, original: false }, 'foreground')}
              />
            </label>
            <label>
              Background
              <input
                type="color"
                value={tools.settings.background}
                onChange={(e) => tools.edit({ background: e.target.value, transparent: false }, 'background')}
              />
            </label>
            {tools.error && <p role="alert">{tools.error}</p>}
            {(tools.loading || tools.progress < 100) && (
              <p role="status">{tools.loading ? 'Reading image…' : `Processing ${tools.progress}%`}</p>
            )}
            <button
              className="button primary"
              disabled={!tools.source}
              onClick={() => {
                if (tools.source) continueInStudio(tools.source, tools.settings)
              }}
            >
              Continue in Studio <ArrowUpRight size={16} />
            </button>
          </div>
        </div>
      </section>
      <section className="site-width landing-section" id="gallery">
        <header className="section-heading">
          <div>
            <h2>Particle studies.</h2>
            <p>Photographs, lettering and geometric studies from the same particle engine.</p>
          </div>
        </header>
        <div className="studies">
          {studies.map(([id, title, look, source]) => (
            <a
              className="study"
              key={id}
              href="#work"
              onClick={() => {
                void open(source).then((success) => {
                  if (success) tools.apply(look)
                })
              }}
            >
              <img src={`/studies/${id}.webp`} loading="lazy" alt="" />
              <span>
                <b>{title}</b>
                <small>{look}</small>
                <ArrowUpRight size={15} />
              </span>
            </a>
          ))}
          {creativePresets
            .filter((preset) =>
              [
                'particle-wordmark',
                'fine-typography',
                'arabic-particle-art',
                'geometric-halftone',
                'spiral-galaxy',
              ].includes(preset.id),
            )
            .map((preset) => (
              <a className="study" key={preset.id} href={`/studio?creative=${preset.id}`}>
                <img src={`/studies/creative/${preset.id}.webp`} alt="" loading="lazy" />
                <span>
                  <b>{preset.name}</b>
                  <small>{preset.source.kind === 'text' ? 'Editable typography' : 'Editable geometry'}</small>
                  <ArrowUpRight size={15} />
                </span>
              </a>
            ))}
        </div>
      </section>
      <Showroom />
      <section className="site-width landing-section" id="spatial-studies">
        <header className="section-heading">
          <div>
            <h2>Particles in space.</h2>
            <p>Orbit a sculpture, work from a model, or give lettering depth.</p>
          </div>
          <a className="button secondary" href="/studio?space=3d">
            Open 3D Studio <ArrowUpRight size={16} />
          </a>
        </header>
        <div className="studies">
          {[
            ['sculpture', 'Abstract Sculpture', 'Procedural 3D', 'preset3d=sculpture'],
            ['knot', 'Mathematical Knot', 'Torus knot', 'preset3d=knot'],
            ['type', 'Extruded Typography', '2.5D relief', 'preset3d=type'],
            ['arch', 'Gallery arch', 'Imported GLB', 'sample3d=arch'],
          ].map(([id, name, caption, query]) => (
            <a className="study" key={id} href={'/studio?space=3d&' + query}>
              <img src={'/studies/3d/' + id + '.webp'} loading="lazy" alt="" />
              <span>
                <b>{name}</b>
                <small>{caption}</small>
                <ArrowUpRight size={15} />
              </span>
            </a>
          ))}
        </div>
      </section>
      <section className="site-width landing-section" id="motion-studies">
        <header className="section-heading">
          <h2>Particles in motion.</h2>
          <a className="button secondary" href="/studio?motion=0&simple=1">
            Open Motion Studio ↗
          </a>
        </header>
        <Sequence />
        <div className="studies">
          {['Formation', 'Sphere to cube', 'Magnetic cursor', 'Scroll sculpture', 'Orbital sculpture'].map(
            (name, i) => {
              const id = [0, 6, 12, 29, 5][i]
              return (
                <a className="study" key={name} href={'/studio?motion=' + id}>
                  <picture>
                    <source
                      media="(prefers-reduced-motion: reduce)"
                      srcSet={'/studies/motion/' + id + '.webp'}
                    />
                    <img loading="lazy" src={'/studies/motion/' + id + '-loop.webp'} alt="" />
                  </picture>
                  <span>
                    <b>{name}</b>
                    <ArrowUpRight size={15} />
                  </span>
                </a>
              )
            },
          )}
        </div>
      </section>
      <section className="site-width landing-section">
        <header className="section-heading">
          <h2>Take your particles with you.</h2>
          <a className="button secondary" href="/studio?motion=6">
            Make an export ↗
          </a>
        </header>
        <div className="export-study">
          <video
            controls
            playsInline
            preload="none"
            poster="/studies/export/sample.png"
            src="/studies/export/sample.mp4"
            aria-label="Exported MP4 example"
          />
          <div>
            <h3>From a single frame to a scrolling website</h3>
            <p>
              Download transparent images, short animations and 3D point clouds. Bring your work to the web
              with standalone HTML, React components or a scroll-driven GSAP experience.
            </p>
            <p>Try these files exported from the sphere-to-cube study.</p>
            <pre dir="ltr">
              <code>
                {"import { mount } from './particles.js'\nconst art = mount(document.body)\nart.seek(2)"}
              </code>
            </pre>
            <a href="/docs#integrations">HTML · React · Three.js · GSAP ↗</a>
            <p>Video encoding depends on your browser.</p>
            {['png', 'gif', 'glb', 'mp4', 'html'].map((ext) => (
              <a className="button secondary" key={ext} download href={'/studies/export/sample.' + ext}>
                ↓ {ext.toUpperCase()}
              </a>
            ))}
          </div>
        </div>
      </section>
      <section className="site-width landing-section workflow">
        <h2>From image to artwork.</h2>
        <ol>
          <li>
            <b>Import</b>
            <p>Drop a PNG, JPEG, WebP or simple SVG into the Studio.</p>
          </li>
          <li>
            <b>Customize</b>
            <p>Choose a style, shape the dots, then compare with the source.</p>
          </li>
          <li>
            <b>Create</b>
            <p>Refine your particle study in the canvas and inspect it fullscreen.</p>
          </li>
        </ol>
        <div className="private-note" id="privacy">
          <LockKeyhole size={19} />
          <div>
            <h3>Processed on your device</h3>
            <p>Your images stay in the browser. No uploads, accounts or tracking.</p>
          </div>
          <a href="/docs">Read the guide ↗</a>
        </div>
      </section>
      <section className="outro site-width">
        <Study id={17} effect={11} />
        <div>
          <h2>Make something extraordinary.</h2>
          <a className="button primary" href="/studio">
            Open Studio ↗
          </a>
        </div>
      </section>
    </main>
  )
}
