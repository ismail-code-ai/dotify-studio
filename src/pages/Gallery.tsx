import { translate } from '../locale'
import { useState } from 'react'
import { Heart } from 'lucide-react'
import { creativePresets } from '../presets/creative'
import { recipes } from '../motion/model'
import { forms } from '../art/surfaces'
import { Study } from '../art/Study'
const cards = [
  ...['portrait', 'automotive', 'astronaut', 'architecture', 'organic', 'color'].map((key, i) => ({
    name: ['Grace Hopper', 'Night drive', 'Astronaut', 'Concrete', 'Growth', 'Color'][i]!,
    category: i % 2 ? 'Dithering' : 'Halftone',
    src: '/studies/forms/' + key + '.webp',
    url: '/studio?example=' + key,
  })),
  ...creativePresets.map((p) => ({
    name: p.name,
    category: p.source.kind === 'text' ? 'Typography' : 'Geometry',
    src: '/studies/creative/' + p.id + '.webp',
    url: '/studio?creative=' + p.id,
  })),
  ...['arch', 'knot', 'dna', 'heart', 'type', 'galaxy', 'saturn', 'tunnel', 'sculpture'].map((key) => ({
    name: key,
    category: '3D',
    src: '/studies/3d/' + key + '.webp',
    url: '/studio?space=3d&' + (key === 'arch' ? 'sample3d=' : 'preset3d=') + key,
  })),
  ...recipes.map((name, i) => ({
    name,
    category: i >= 24 ? 'Scroll-driven' : i >= 12 && i < 18 ? 'Interactive' : 'Motion',
    src: '/studies/motion/' + i + '.webp',
    url: '/studio?motion=' + i + '&simple=1',
  })),
  ...forms.map((name, i) => ({
    name,
    category: 'Abstract',
    src: '/studies/forms/' + i + '.webp',
    url: '/studio?space=3d&study=' + i,
  })),
]
export default function Gallery() {
  const [query, search] = useState(''),
    [filter, choose] = useState('All'),
    [item, show] = useState<(typeof cards)[number]>()
  const [favorites, save] = useState<string[]>(() => {
    try {
      const v = JSON.parse(localStorage.getItem('dotify-stars') || '[]')
      return Array.isArray(v) ? v : []
    } catch {
      return []
    }
  })
  const [message, say] = useState('')
  const visible = cards.filter(
    (c) =>
      (filter === 'All' || filter === c.category || (filter === 'Favorites' && favorites.includes(c.url))) &&
      (c.name + ' ' + c.category + ' ' + translate(c.name) + ' ' + translate(c.category))
        .toLowerCase()
        .includes(query.toLowerCase()),
  )
  return (
    <main id="main-content" className="site-width library">
      <p className="technical-label">
        <i />
        Collection / {visible.length}
      </p>
      <h1>Gallery</h1>
      <input
        type="search"
        aria-label="Search gallery"
        placeholder="Search gallery"
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      <nav>
        {['All', 'Favorites', ...new Set(cards.map((c) => c.category))].map((f) => (
          <button aria-pressed={filter === f} key={f} onClick={() => choose(f)}>
            {f}
          </button>
        ))}
      </nav>
      {message}
      <div className="collection">
        {visible.map((c) => (
          <article key={c.url}>
            <button className="poster" onClick={() => show(c)}>
              <img loading="lazy" src={c.src} alt="" />
              <strong>{c.name}</strong>
              <small>{c.category}</small>
            </button>
            <button
              aria-label={'Favorite ' + c.name}
              aria-pressed={favorites.includes(c.url)}
              onClick={() => {
                const next = favorites.includes(c.url)
                  ? favorites.filter((x) => x !== c.url)
                  : [...favorites, c.url]
                save(next)
                try {
                  localStorage.setItem('dotify-stars', JSON.stringify(next))
                } catch {
                  say('Storage unavailable')
                }
              }}
            >
              <Heart size={17} />
            </button>
          </article>
        ))}
      </div>
      {!visible.length && <p>No matching studies</p>}
      {item && (
        <dialog
          aria-labelledby="artwork-name"
          className="sheet7"
          ref={(el) => {
            if (el && !el.open) el.showModal()
          }}
          onClose={() => show(undefined)}
        >
          <button onClick={(e) => e.currentTarget.closest('dialog')?.close()}>Close</button>
          {item.category === 'Abstract' ? (
            <Study id={forms.indexOf(item.name)} />
          ) : (
            <img src={item.src} alt="" />
          )}
          <p className="technical-label">{item.category}</p>
          <h2 id="artwork-name">{item.name}</h2>
          <a className="button primary" href={item.url}>
            Open in Studio ↗
          </a>
        </dialog>
      )}
    </main>
  )
}
