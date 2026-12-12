import { ArrowUpRight } from 'lucide-react'
import { ParticleCanvas } from '../components/ParticleCanvas'
import { presets } from '../presets/procedural'

export function PresetCards() {
  return (
    <div className="preset-grid">
      {presets.map(preset => (
        <a className="preset-card" key={preset.id} href={'/studio?preset=' + preset.id}>
          <div className="preset-image">
            <ParticleCanvas preset={{ ...preset, count: Math.round(preset.count * 0.65) }}
              label={preset.name + ' particle artwork'} interactive />
          </div>
          <div className="preset-info">
            <div><h3>{preset.name}</h3><p>{preset.caption}</p></div>
            <ArrowUpRight size={19} aria-hidden="true" />
          </div>
        </a>
      ))}
    </div>
  )
}

export default function Presets() {
  return (
    <main className="site-width interior" id="main-content">
      <p className="technical-label"><i /> Procedural library</p>
      <h1>Presets</h1>
      <p className="interior-intro">Start with an original particle study and make it your own in the Studio.</p>
      <PresetCards />
    </main>
  )
}
