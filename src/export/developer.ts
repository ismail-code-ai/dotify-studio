import { reactEntry } from './react'
import { gsapCode } from './gsap'
import { three } from './three'
import runtime from 'virtual:player'
import { serialize } from './project'
import type { Options, Scene } from './scene'
import license from './three-license.txt?raw'
export function generate(scene: Scene, o: Options, format: string) {
  if (
    !/^#[A-Za-z][A-Za-z0-9_-]*$/.test(o.selector) ||
    !/^[A-Za-z][A-Za-z0-9_-]*$/.test(o.name) ||
    !/^[A-Z][A-Za-z0-9]*$/.test(o.component)
  )
    throw Error('Invalid integration names')
  // Package the selected particles only. Keep matched A/B indices aligned.
  const count = Math.min(o.count, scene.a.sizes.length)
  const take = (v: Float32Array, stride: number) =>
    Float32Array.from({ length: count * stride }, (_, i) => {
      const j = Math.floor(i / stride)
      return v[(scene.project ? j : Math.floor((j * scene.a.sizes.length) / count)) * stride + (i % stride)]!
    })
  const subset = (a: Scene['a']) => ({
    positions: take(a.positions, 3),
    colors: take(a.colors, 3),
    sizes: take(a.sizes, 1),
  })
  const data = serialize({
    ...scene,
    metadata: undefined,
    normals: undefined,
    a: subset(scene.a),
    b: scene.b && subset(scene.b),
    alpha: scene.alpha && take(scene.alpha, 1),
    project: scene.project && {
      ...scene.project,
      count,
      scroll: { ...scene.project.scroll, distance: o.distance, smooth: o.scrub, pin: o.pin },
    },
  })
  if (data.length > 24000000) throw Error('Code package exceeds 24 MB. Reduce source particles.')
  const literal = (v: unknown) => JSON.stringify(v).replaceAll('<', '\\u003c')
  const config = 'const data = ' + literal(data) + '\nconst options = ' + literal(o) + '\n'
  const css =
    'body{margin:0}main{margin:auto;width:' +
    (o.fullscreen ? '100%' : 'min(100%,' + o.width + 'px)') +
    '}button{position:fixed;bottom:1rem;left:1rem;padding:.7rem}'
  const shell =
    '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
    o.name +
    '</title><style>' +
    css +
    '</style></head><body><main id="' +
    o.selector.slice(1) +
    '"></main>'
  const html =
    shell +
    '<script>' +
    runtime +
    '\n' +
    config +
    'const player = Dotify.mount(document.querySelector(options.selector),data,options); window.addEventListener("pagehide",()=>player.dispose())</script></body></html>'
  const files: Record<string, string> = {}
  const deps: Record<string, string> = { vite: '7.3.8' }
  const react = format.startsWith('React'),
    typed = format === 'React TS',
    gsap = format === 'GSAP',
    gpu = format === 'Three.js'
  const extension = react ? (typed ? 'tsx' : 'jsx') : 'js'

  let main =
    "import { mount } from './particles.js'\nconst player = mount(document.querySelector(" +
    literal(o.selector) +
    "))\nwindow.addEventListener('pagehide', () => player.dispose())\n"
  if (react) main = reactEntry(files, deps, o, typed, extension)
  if (gpu) deps.three = '0.183.0'
  if (gsap) deps.gsap = '3.15.1'
  files['src/main.' + extension] = main
  files['src/particles.js'] =
    (gpu ? three : gsap ? gsapCode : '') +
    '\n' +
    runtime +
    '\n' +
    config +
    `
export function mount(host, settings={}) {
  ${gpu ? 'const renderer=createRenderer()' : ''}
  const player=Dotify.mount(host,data,{...options,...settings${gsap ? ',scroll:false,autoplay:false,controls:false' : ''}}${gpu ? ',renderer.paint' : ''})
  ${gsap ? 'const disconnect=connect(host,player)' : ''}
  return {...player,dispose(){
    ${gsap ? 'disconnect()' : gpu ? 'renderer.dispose()' : ''}
    player.dispose()
  }}
}`
  files['index.html'] =
    shell + '<script type="module" src="./src/main.' + extension + '"></script></body></html>'
  files['package.json'] = JSON.stringify(
    {
      name: o.name.toLowerCase(),
      private: true,
      type: 'module',
      scripts: { dev: 'vite', build: 'vite build', preview: 'vite preview' },
      dependencies: deps,
    },
    null,
    2,
  )
  files['README.md'] =
    'Use Node 24. Run npm install, npm run dev, then npm run build. Serve dist/ on any static host. See src/main.' +
    extension +
    ' for integration. Import { mount } from ./src/particles.js and call const art = mount(document.querySelector("' +
    o.selector +
    '"), {autoplay:false}). Call art.dispose() when your view unmounts. Drag to orbit and use the wheel to zoom if camera controls are enabled. Wheel zoom is disabled in scroll mode. The mount(host, settings) API returns play(), pause(), seek(seconds), resize() and dispose(). The embedded data includes sampled particles. Supply your own artwork credits. Scroll mode uses vertical page scrolling. Three.js renders projected circular points.'
  files['LICENSES.txt'] =
    'Three.js bundled math and rendering utilities\n' +
    license +
    '\nArtwork supplied by the creator. Dependencies and versions in package.json. ' +
    (gsap ? 'GSAP Standard License https://gsap.com/standard-license/' : '')
  return {
    files:
      format === 'HTML'
        ? { 'index.html': html.replace('</body>', '<!-- ' + license.replaceAll('--', '—') + ' --></body>') }
        : files,
    html,
  }
}
