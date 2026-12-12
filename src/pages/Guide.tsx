import { translate } from '../locale'
import { useState } from 'react'
const topics = [
  [
    'Getting started',
    'Open Studio and choose an image, text, a shape or a 3D model. Save a local project before leaving.',
  ],
  [
    'Image particles',
    'Choose a sample or drop a PNG, JPEG, WebP or simple SVG. Adjust density and color. Use Compare to reveal the original.',
  ],
  [
    'Typography',
    'Choose Text and type a line. For Arabic choose IBM Plex Sans Arabic and right-to-left direction. Change spacing, weight and size.',
  ],
  [
    '3D models',
    'Open 3D and load GLB, embedded glTF, OBJ, STL or PLY up to 12 MiB. Drag to orbit and pinch to zoom. Fit restores the framing.',
  ],
  [
    'Motion',
    'Choose two sources and a preset. Play the result. In Advanced, select a track and add keys to animate a property.',
  ],
  [
    'Scroll animations',
    'Enable Scroll Motion and scroll inside the preview. Set the distance and pinning. Scroll back to reverse the sequence.',
  ],
  [
    'Exporting',
    'Pick a format, quality and background. Export and then download. A portable project includes sampled particles. Keep original files separately.',
  ],
  [
    'Browser compatibility',
    'WebM and MP4 need a compatible browser encoder. Use a PNG sequence when encoding is unavailable.',
  ],
  [
    'Troubleshooting',
    'Reduce resolution or shorten the animation if memory is low. Download a backup before clearing site data.',
  ],
  [
    'Keyboard shortcuts',
    'Tab moves between controls. Arrow keys adjust sliders. Ctrl or Cmd + Z undoes an edit. Shift + Ctrl or Cmd + Z redoes it. Escape closes a dialog.',
  ],
]
const samples = [
  ['HTML', '<iframe title="Artwork" src="./art.html"></iframe>'],
  [
    'React',
    "import ParticleArt from './src/ParticleArt'\nexport default function Hero(){\n  return <ParticleArt autoplay interactive />\n}",
  ],
  [
    'Three.js',
    "import { mount } from './src/particles.js'\nconst art = mount(document.querySelector('#art'))\nart.seek(2)\n// On unmount\n// art.dispose()",
  ],
  [
    'GSAP',
    "import { mount } from './src/particles.js'\n// The exported GSAP module registers ScrollTrigger.\nconst art = mount(document.querySelector('#art'))",
  ],
]
export default function Guide() {
  const [q, set] = useState(''),
    [status, say] = useState('')
  return (
    <main className="library site-width" id="main-content">
      <p className="technical-label">
        <i /> Documentation
      </p>
      <h1>Studio guide</h1>
      <input
        type="search"
        aria-label="Search documentation"
        placeholder="Search documentation"
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      <div className="guide7">
        <aside>
          {topics.map(([name], i) => (
            <a key={name} href={'#topic' + i}>
              {name}
            </a>
          ))}
          <a href="#integrations">Developer code</a>
        </aside>
        <div>
          {topics.map(
            ([name, body], i) =>
              (name + ' ' + body + ' ' + translate(name!) + ' ' + translate(body!))
                .toLowerCase()
                .includes(q.toLowerCase()) && (
                <section key={name} id={'topic' + i}>
                  <h2>{name}</h2>
                  <p>{body}</p>
                </section>
              ),
          )}
          <section id="integrations">
            <h2>Developer code</h2>
            <p>
              Use the matching export package. Save standalone HTML as art.html. For modules use Node 24 and
              run npm install, then npm run dev. Mount in an element with the ID art.
            </p>
            {samples.map(([name, code]) => (
              <div key={name}>
                <h3>{name}</h3>
                <pre tabIndex={0}>
                  <code>{code}</code>
                </pre>
                <button
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(code!)
                      say(name + ' ✓')
                    } catch {
                      say('Select and copy the code manually.')
                    }
                  }}
                >
                  Copy code
                </button>
              </div>
            ))}
            <p role="status">{status}</p>
          </section>
        </div>
      </div>
    </main>
  )
}
