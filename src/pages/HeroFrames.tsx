import { jobs, wake } from '../art/scheduler'
import { ArrowDown, ArrowUpRight } from 'lucide-react'
import { useEffect, useRef } from 'react'
import './cinema.css'

const scenes = [
  ['Image to particles', 'Light becomes form.', 'Sample the highlights and shadows of a photograph.'],
  ['Text, logos and shapes', 'Write with dots.', 'Turn a wordmark or a symbol into individual particles.'],
  ['Three dimensions', 'Give it depth.', 'Sample a surface, sculpt a volume or import a model.'],
  ['Motion Studio', 'Set it in motion.', 'Shape the path between two forms and scrub through time.'],
]

export function HeroFrames() {
  const section = useRef<HTMLElement>(null)
  useEffect(() => {
    const host = section.current!
    const canvas = host.querySelector('canvas')!
    const copies = Array.from(host.querySelectorAll<HTMLElement>('.film-copy'))
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let dead = false,
      visible = true,
      progress = 0,
      previous = -1
    let engine: ReturnType<typeof import('../art/cinema').createCinema> | undefined
    let trigger: import('gsap/ScrollTrigger').ScrollTrigger | undefined
    const fallback = host.querySelector<HTMLImageElement>('.film-static')!
    // WebKit can present the previous WebGL buffer until the next draw. Submit the
    // final state once more on the first quiet frame, never on a running clock.
    const settleWebKit =
      CSS.supports('-webkit-touch-callout', 'none') ||
      (/AppleWebKit/.test(navigator.userAgent) && !/(Chrome|Chromium)/.test(navigator.userAgent))
    let settle = false
    function paint(force = false) {
      if (force) previous = -1
      jobs.add(frame)
      wake()
    }
    function render(phase: number) {
      try {
        engine?.draw(phase)
      } catch {
        engine?.dispose()
        engine = undefined
        canvas.hidden = true
      }
    }
    function frame() {
      jobs.delete(frame)
      if (dead || !visible || document.hidden) return
      const phase = reduced.matches ? 0 : progress * 6
      if (previous === phase) {
        if (settle && engine && !reduced.matches) render(phase)
        settle = false
        return
      }
      previous = phase
      host.dataset.phase = String(phase)
      host.dataset.stage = String(reduced.matches ? 1 : Math.round(phase))
      host.style.setProperty('--travel', String(progress))
      host.style.setProperty('--exit', String(Math.min(1, Math.max(0, (phase - 5.13) / 0.87))))
      const portrait = Math.max(0, 1 - Math.abs(phase - 2) * 1.65)
      host.style.setProperty('--portrait', String(portrait))
      copies.forEach((copy, i) => {
        const delta = phase - (i ? i + 1 : 0)
        const amount = Math.min(1, Math.max(0, (0.5 - Math.abs(delta)) / 0.28))
        copy.style.clipPath = 'inset(0 0 ' + (100 - amount * 100) + '% 0)'
        copy.style.transform = 'translateY(' + -delta * 42 + 'px)'
        copy.style.opacity = String(amount)
        if (copy.inert !== (amount === 0)) copy.inert = amount === 0
      })
      if (engine && !reduced.matches) {
        render(phase)
        if (settleWebKit) {
          settle = true
          jobs.add(frame)
        }
      }
      if (!engine || reduced.matches) {
        const id = [7, 20, 0, 7, 7, 8, 8][Math.round(phase)]
        const src = Math.round(phase) === 3 ? '/studies/3d/type.webp' : '/studies/forms/' + id + '.webp'
        if (fallback.getAttribute('src') !== src) fallback.src = src
      }
    }
    const redraw = () => paint(true)
    function sync() {
      canvas.hidden = !engine || reduced.matches
      if (!engine && !reduced.matches) void boot()
      redraw()
    }
    async function boot() {
      try {
        const photo = host.querySelector<HTMLImageElement>('.film-photo img')!
        const [{ createCinema }] = await Promise.all([import('../art/cinema'), photo.decode()])
        if (dead || engine || reduced.matches) return
        engine = createCinema(canvas, photo)
        canvas.hidden = false
        redraw()
      } catch {
        canvas.hidden = true
      }
    }
    const lost = (e: Event) => {
      e.preventDefault()
      canvas.hidden = true
      engine?.dispose()
      engine = undefined
      redraw()
    }
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', sync)
    const visibility = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting
      redraw()
    })
    visibility.observe(host)
    const resize = new ResizeObserver(redraw)
    resize.observe(canvas.parentElement!)
    const appearance = new MutationObserver(redraw)
    appearance.observe(document.documentElement, { attributes: true, attributeFilter: ['dir', 'data-theme'] })
    document.addEventListener('visibilitychange', redraw)
    reduced.addEventListener('change', sync)
    sync()
    void Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([{ gsap }, { ScrollTrigger }]) => {
      if (dead) return
      gsap.registerPlugin(ScrollTrigger)
      trigger = ScrollTrigger.create({
        trigger: host,
        start: 'top top',
        end: () => '+=' + Math.max(1, host.offsetHeight - canvas.parentElement!.offsetHeight),
        onUpdate: (self) => {
          progress = self.progress
          paint()
        },
        onRefresh: (self) => {
          progress = self.progress
          redraw()
        },
      })
    })
    return () => {
      dead = true
      jobs.delete(frame)
      trigger?.kill()
      engine?.dispose()
      visibility.disconnect()
      resize.disconnect()
      appearance.disconnect()
      document.removeEventListener('visibilitychange', redraw)
      reduced.removeEventListener('change', sync)
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', sync)
    }
  }, [])
  return (
    <section ref={section} className="hero-story film" aria-label="Scroll-driven particle study">
      <div className="film-pin">
        <canvas hidden aria-hidden="true" />
        <img className="film-static" src="/studies/forms/7.webp" alt="" />
        <div className="film-text site-width">
          <div className="film-copy">
            <p className="technical-label">
              <i /> Particle art studio
            </p>
            <h1 aria-label="Everything is made of dots. Turn anything into particles">
              Everything
              <br />
              is made of <br />
              dots<span>.</span>
            </h1>
            <p className="hero-description">
              Transform images, typography and geometry into living particle art.
            </p>
            <div className="hero-actions">
              <a className="button primary" href="/studio">
                Start Creating <ArrowUpRight size={18} />
              </a>
              <a className="button secondary" href="/gallery">
                Explore the gallery
              </a>
            </div>
          </div>
          {scenes.map(([label, title, detail]) => (
            <div key={label} className="film-copy">
              <p className="technical-label">
                <i />
                {label}
              </p>
              <h2>{title}</h2>
              <p className="hero-description">{detail}</p>
            </div>
          ))}
        </div>
        <figure className="film-photo">
          <img src="/portrait.jpg" alt="Grace Hopper" />
          <figcaption>Original photograph</figcaption>
        </figure>
        <a className="film-skip" href="#work">
          <ArrowDown size={16} />
          Try the demo
        </a>
        <div className="film-meter" aria-hidden="true" />
      </div>
    </section>
  )
}
