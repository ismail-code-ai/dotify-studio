import { ArrowUpRight } from 'lucide-react'

export default function Guide() {
  return (
    <main id="main-content" className="site-width interior guide">
      <p className="technical-label"><i /> Working with particles</p>
      <h1>Studio guide</h1>
      <p className="interior-intro">Make a particle study from a built-in form.</p>
      <div className="guide-steps">
        <section><h2>Choose a source</h2><p>Open the Studio and choose Orbital bloom, Double helix, or Standing wave. Each preset loads its own point count, viewing angle, and reproducible seed.</p></section>
        <section><h2>Shape the artwork</h2><p>Adjust count, size, opacity, or mark shape with the Properties panel. Change foreground and background colors, rotate the scene, or change the seed to vary the distribution.</p></section>
        <section><h2>Frame the preview</h2><p>Use the zoom buttons or the Fit button. Move the pointer over the canvas for a slight change in perspective, or use the rotation control for precise placement. The pointer effect follows reduced-motion preferences.</p></section>
        <section><h2>Upcoming tools</h2><p>Local image processing comes in Phase 02. Model imports, animation, media export, and website integrations are scheduled for later phases.</p></section>
      </div>
      <a href="/studio" className="button primary">Open Studio <ArrowUpRight size={16} /></a>
    </main>
  )
}
