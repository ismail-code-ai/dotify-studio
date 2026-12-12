import { useState, useRef } from 'react'
import { Study } from './Study'
import { forms, backgrounds } from './surfaces'
export function Showroom() {
  const [id, select] = useState(4),
    [effect, set] = useState(1),
    [speed, rate] = useState(1),
    [rotation, turn] = useState(0)
  const [count, setCount] = useState(34000),
    [accent, color] = useState('#ff641e'),
    [scale, size] = useState(1),
    [noise, scatter] = useState(1),
    [influence, point] = useState(1)
  return (
    <section id="explore" className="site-width landing-section">
      <header className="section-heading">
        <h2>Sculpt with dots.</h2>
        <a className="button secondary" href="/gallery">
          All studies ↗
        </a>
      </header>
      <div className="showroom">
        <div className="plinth">
          <Study
            id={id}
            effect={effect}
            speed={speed}
            rotation={rotation}
            count={count}
            accent={accent}
            scale={scale}
            noise={noise}
            influence={influence}
          />
        </div>
        <div className="curator">
          <p className="technical-label">
            <i />
            Live sculpture
          </p>
          <h3>{forms[id]}</h3>
          <label>
            Form
            <select value={id} onChange={(e) => select(+e.target.value)}>
              {forms.map((name, i) => (
                <option key={name} value={i}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Background
            <select value={effect} onChange={(e) => set(+e.target.value)}>
              {backgrounds.map((name, i) => (
                <option key={name} value={i}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Rotation
            <input
              type="range"
              value={rotation}
              onChange={(e) => turn(+e.target.value)}
              min="0"
              max="6.28"
              step=".01"
            />
          </label>
          <label>
            Speed
            <input
              type="number"
              value={speed}
              min="0"
              max="3"
              step=".1"
              onChange={(e) => rate(Math.min(3, Math.max(0, +e.target.value)))}
            />
          </label>
          <details>
            <summary>Advanced settings</summary>
            <label>
              Particles
              <input
                type="number"
                min="1000"
                max="60000"
                step="1000"
                value={count}
                onChange={(e) => setCount(Math.max(1000, Math.min(60000, +e.target.value)))}
              />
            </label>
            <label>
              Color
              <input type="color" value={accent} onChange={(e) => color(e.target.value)} />
            </label>
            <label>
              Scale
              <input
                type="number"
                min=".1"
                max="2"
                step=".1"
                value={scale}
                onChange={(e) => size(Math.max(0.1, Math.min(2, +e.target.value)))}
              />
            </label>
            <label>
              Noise
              <input
                type="number"
                min="0"
                max="3"
                step=".1"
                value={noise}
                onChange={(e) => scatter(Math.max(0, Math.min(3, +e.target.value)))}
              />
            </label>
            <label>
              Pointer
              <input
                type="number"
                min="0"
                max="3"
                step=".1"
                value={influence}
                onChange={(e) => point(Math.max(0, Math.min(3, +e.target.value)))}
              />
            </label>
            <p>Preview only. Studio starts with the base form.</p>
          </details>
          <a className="button primary" href={'/studio?space=3d&study=' + id}>
            Edit form in Studio ↗
          </a>
        </div>
      </div>
    </section>
  )
}
const chapters = [
  'Formation',
  'Morphing',
  'Fragmentation',
  'Explosion',
  'Reconstruction',
  'Wave',
  'Pointer',
  'Scroll',
]
export function Sequence() {
  const [progress, set] = useState(0),
    lane = useRef<HTMLDivElement>(null)
  const index = Math.min(7, Math.floor(progress * 8))
  return (
    <div className="sequence">
      <div className="plinth">
        <Study
          id={[0, 21, 5, 20, 23, 8, 19, 16][index]!}
          effect={index}
          progress={progress * 8 - index}
          scale={index === 0 ? 0.53 + progress * 4 : 1}
        />
      </div>
      <div className="scrub">
        <p className="technical-label">0{index + 1} / 08</p>
        <h3>{chapters[index]}</h3>
        <label>
          Scrub the sequence
          <input
            aria-label="Sequence progress"
            type="range"
            min={0}
            max={1}
            step=".001"
            value={progress}
            onChange={(e) => {
              const el = lane.current!
              el.scrollTop = +e.target.value * (el.scrollHeight - el.clientHeight)
              set(+e.target.value)
            }}
          />
        </label>
        <a className="button secondary" href={'/studio?motion=' + [0, 6, 2, 1, 11, 23, 13, 26][index]!}>
          Edit motion ↗
        </a>
      </div>
      <div
        ref={lane}
        className="seq-scroll"
        onPointerMove={(e) => {
          if (index === 6)
            e.currentTarget.parentElement
              ?.querySelector('canvas')
              ?.dispatchEvent(new PointerEvent('pointermove', { clientX: e.clientX, clientY: e.clientY }))
        }}
        aria-label="Scroll through motion studies"
        tabIndex={0}
        onScroll={(e) => {
          const el = e.currentTarget
          set(el.scrollTop / (el.scrollHeight - el.clientHeight))
        }}
      >
        <div />
      </div>
    </div>
  )
}
