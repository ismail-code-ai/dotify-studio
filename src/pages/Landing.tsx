import { ArrowDown, ArrowRight, ArrowUpRight, Braces, Grid3X3, LockKeyhole, SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { ParticleCanvas } from '../components/ParticleCanvas'
import { defaultPreset } from '../presets/procedural'
import { PresetCards } from './Presets'

const comparisonPreset = { ...defaultPreset, count: 9500 }
const count = new Intl.NumberFormat('en-US').format(defaultPreset.count)

export default function Landing() {
  const [comparison, setComparison] = useState<'surface' | 'particles'>('particles')

  return (
    <main id="main-content">
      <section className="hero site-width" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="technical-label"><i /> Browser-based particle editor</p>
          <h1 id="hero-title">Turn anything<br />into particles<span>.</span></h1>
          <p className="hero-description">Sculpt points of light into something original. Explore procedural forms and adjust every dot in a workspace that runs on your device.</p>
          <div className="hero-actions">
            <a href="/studio" className="button primary">Start Creating <ArrowUpRight size={18} /></a>
            <a href="#work" className="button secondary">Explore the work <ArrowDown size={15} /></a>
          </div>
        </div>
        <figure className="specimen">
          <div className="specimen-window">
            <ParticleCanvas preset={defaultPreset} label="Orbital bloom, a white stippled planet crossed by fine orange orbital rings" interactive />
            <div className="specimen-grid" aria-hidden="true" />
            <span className="corner top-left" aria-hidden="true"/><span className="corner top-right" aria-hidden="true"/>
            <span className="corner bottom-left" aria-hidden="true"/><span className="corner bottom-right" aria-hidden="true"/>
            <div className="specimen-mode"><i /> LIVE CANVAS</div>
            <span className="specimen-cross" aria-hidden="true">+</span>
            <span className="specimen-axis" aria-hidden="true">X <span>·</span> Y</span>
          </div>
          <figcaption>
            <span><b>Orbital bloom</b><span className="specimen-caption-note"> / Procedural study</span></span>
            <span>{count} POINTS</span>
          </figcaption>
        </figure>
      </section>

      <div className="principles-band">
        <div className="site-width principles">
          <span><Grid3X3 size={16} /> Procedural forms</span>
          <span><SlidersHorizontal size={16} /> Live editing</span>
          <span><LockKeyhole size={16} /> Local by design</span>
        </div>
      </div>

      <section className="site-width landing-section" id="work">
        <div className="section-heading">
          <div><h2>The shape of a dot.</h2><p>Switch between a smooth illustration and its procedural particle study.</p></div>
          <div className="segmented" role="group" aria-label="Comparison view">
            <button aria-pressed={comparison === 'surface'} onClick={() => setComparison('surface')}>Surface</button>
            <button aria-pressed={comparison === 'particles'} onClick={() => setComparison('particles')}>Particles</button>
          </div>
        </div>
        <div className="comparison-image">
          <ParticleCanvas preset={comparisonPreset} solid={comparison === 'surface'}
            label={comparison === 'surface' ? 'Smooth orbital illustration' : 'Orbital particle study'} />
        </div>
      </section>

      <section className="site-width landing-section gallery-section">
        <div className="section-heading">
          <div><h2>Start with a study.</h2><p>Open a preset and shape it in the Studio.</p></div>
          <a href="/presets" className="button secondary">Browse presets <ArrowRight size={16} /></a>
        </div>
        <PresetCards />
      </section>

      <section className="site-width landing-section details-section" id="privacy">
        <article><Braces size={22} /><h2>Sources and formats</h2>
          <p>Start with three built-in procedural forms. Image formats such as PNG, JPEG, WebP, and SVG are planned for the next phase. Text and 3D import follow in later phases.</p>
          <a href="/docs">Read the guide <ArrowRight size={15} /></a>
        </article>
        <article><LockKeyhole size={22} /><h2>Local by design</h2>
          <p>Your browser generates and renders every point. DOTIFY STUDIO uses no accounts, analytics, or file uploads.</p>
        </article>
      </section>
    </main>
  )
}
