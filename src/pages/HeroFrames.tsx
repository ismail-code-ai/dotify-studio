import { useEffect, useRef, useState } from 'react'

const labels = [
  'Original photograph',
  'Classic halftone',
  'Fine stippling',
  'RGB particles',
  'Dispersion',
  'Reconstruction',
]
const assets = [
  '/portrait.jpg',
  '/studies/hero-halftone.webp',
  '/studies/hero-stippling.webp',
  '/studies/hero-rgb.webp',
]

export function HeroFrames() {
  const section = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const rgb = useRef<HTMLImageElement>(null)
  const particles = useRef<ImageData | null>(null)
  const [progress, setProgress] = useState(0)
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const element = section.current!
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let visible = true
    const update = () => {
      frame = 0
      const bounds = element.getBoundingClientRect()
      setProgress(5 * Math.max(0, Math.min(1, -bounds.top / Math.max(1, bounds.height - window.innerHeight))))
    }
    const queue = () => {
      if (!motion.matches && visible && !frame) frame = requestAnimationFrame(update)
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting
      queue()
    })
    observer.observe(element)
    const syncMotion = () => {
      setReduced(motion.matches)
      queue()
    }
    motion.addEventListener('change', syncMotion)
    window.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', queue)
    queue()
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      motion.removeEventListener('change', syncMotion)
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
    }
  }, [])
  const scatter = Math.max(0, 1 - Math.abs(progress - 4))
  const drawScatter = () => {
    const image = rgb.current
    const context = canvas.current?.getContext('2d')
    if (!context || !image?.complete || !image.naturalWidth || !scatter || reduced) return
    if (!particles.current) {
      const sample = document.createElement('canvas')
      sample.width = 88
      sample.height = 105
      const source = sample.getContext('2d')!
      source.drawImage(image, 0, 0, 88, 105)
      particles.current = source.getImageData(0, 0, 88, 105)
    }
    const { data } = particles.current
    context.clearRect(0, 0, 176, 210)
    for (let y = 0; y < 105; y++)
      for (let x = 0; x < 88; x++) {
        const i = (y * 88 + x) * 4
        const [r, g, b] = [data[i]!, data[i + 1]!, data[i + 2]!]
        if (Math.max(r, g, b) < 40) continue
        context.fillStyle = `rgb(${r},${g},${b})`
        context.fillRect(
          x * 2 + scatter * ((x - 44) * 1.7 + Math.sin(i) * 26),
          y * 2 + scatter * (y - 52 + Math.cos(i) * 26),
          1.6,
          1.6,
        )
      }
  }
  useEffect(drawScatter)
  const stage = reduced ? 1 : Math.round(progress)
  return (
    <section
      ref={section}
      className="hero-story"
      data-stage={stage}
      data-reduced={reduced}
      aria-label="Scroll-driven particle study"
    >
      <div className="hero-story-inner site-width">
        <div className="hero-copy">
          <p className="technical-label">
            <i /> Image to particle studio
          </p>
          <h1>
            Turn anything
            <br />
            into particles<span>.</span>
          </h1>
          <p className="hero-description">
            Create halftones, stippled portraits and color studies from any image. Every edit stays in your
            browser.
          </p>
          <div className="hero-actions">
            <a className="button primary" href="/studio">
              Start Creating ↗
            </a>
            <a className="button secondary" href="#work">
              Try the demo ↓
            </a>
          </div>
        </div>
        <figure className="hero-frame">
          <div className="hero-artwork">
            {assets.map(
              (src, i) =>
                (!reduced || i === 1) && (
                  <img
                    key={src}
                    ref={i === 3 ? rgb : undefined}
                    onLoad={i === 3 ? drawScatter : undefined}
                    src={src}
                    srcSet={i ? src.replace('.webp', '-small.webp') + ' 420w, ' + src + ' 720w' : undefined}
                    sizes="(max-width: 820px) 400px, 650px"
                    alt=""
                    style={{
                      opacity: reduced
                        ? Number(i === 1)
                        : i === 3
                          ? Math.max(0, Math.min(1, progress - 2))
                          : Math.max(0, 1 - Math.abs(progress - i)),
                    }}
                  />
                ),
            )}
            <canvas
              ref={canvas}
              width={176}
              height={210}
              aria-hidden="true"
              style={{ opacity: reduced ? 0 : scatter }}
            />
          </div>
          <figcaption>
            <b>{labels[stage]}</b>
            <span>Grace Hopper · U.S. Navy</span>
          </figcaption>
          <div className="hero-progress" aria-hidden="true">
            <span style={{ width: (reduced ? 20 : progress * 20) + '%' }} />
          </div>
        </figure>
      </div>
    </section>
  )
}
