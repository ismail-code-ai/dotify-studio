import { defaults, type Scene, type Options } from './scene'
export const groups = [
  ['Images', 'PNG', 'JPEG', 'WebP', 'SVG'],
  ['Animation & video', 'GIF', 'WebM', 'MP4', 'Sequence'],
  ['3D & point clouds', 'PLY', 'XYZ', 'CSV', 'JSON', 'GLB'],
  ['Developer code', 'HTML', 'JavaScript', 'React JS', 'React TS', 'Three.js', 'GSAP'],
  ['Project files', 'DOTIFY'],
]
export const info: Record<string, string> = {
  PNG: 'Lossless RGBA for browsers and design tools. Larger than JPEG.',
  JPEG: 'Compressed photograph for universal viewing. Opaque only.',
  WebP: 'Compressed RGBA for modern browsers. Requires native WebP encoding.',
  SVG: 'Editable 2D paths from this camera. No GPU glow or additive blending. Grouping can change overlaps.',
  GIF: 'Animated image for browsers. Up to 256 colors, binary alpha and centisecond timing.',
  WebM: 'Silent VP8 video for compatible web players. Requires WebCodecs. Opaque.',
  MP4: 'Silent H.264 video for compatible players. Requires AVC WebCodecs. Opaque.',
  Sequence: 'Numbered RGBA PNGs and a JSON manifest for compositing. ZIP limited to 128 MiB of images.',
  PLY: 'ASCII vertices for 3D tools. RGBA, radius, ID and available normals.',
  XYZ: 'Space-separated XYZ RGB for point readers. No alpha or size.',
  CSV: 'Spreadsheet rows with XYZ, RGBA, radius, ID and available normals.',
  JSON: 'Object array for applications with XYZ, RGBA, radius, ID and available normals.',
  GLB: 'glTF 2.0 POINTS with float positions and RGBA. Requires point support. No sizes or shaders.',
  HTML: 'Single offline Canvas page. Open directly in a modern browser.',
  JavaScript: 'Reusable Canvas module with mount, play, pause, seek, resize and dispose.',
  'React JS': 'React 19 JSX component with playback props and lifecycle cleanup.',
  'React TS': 'React 19 TSX component with typed props and lifecycle cleanup.',
  'Three.js': 'WebGL 2 shader points with camera projection. Circular sprites only.',
  GSAP: 'GSAP ScrollTrigger drives vertical progress in both directions. No autoplay.',
  DOTIFY:
    'Portable v1 snapshot. Embeds sampled sources, settings and Motion tracks. Reopen here to render and export. Original input files and editor history are excluded.',
}
export function initial(s: Scene, format: string): Options {
  const p = s.project,
    gif = format === 'GIF'
  return {
    ...defaults,
    mode: s.transparent && !['JPEG', 'WebM', 'MP4'].includes(format) ? 'Transparent' : 'Solid',
    width: gif ? 512 : 1080,
    height: gif ? 512 : 1080,
    fps: gif ? 12 : 24,
    count: s.a.sizes.length,
    time: s.time,
    end: p?.duration ?? 2,
    background: s.background,
    distance: p?.scroll.distance ?? 1800,
    scrub: p?.scroll.smooth ?? 0,
    pin: p?.scroll.pin ?? true,
    scroll: format === 'GSAP' || !!p?.scroll.enabled,
  }
}
export function validate(o: Options, s: Scene, f: string) {
  const mobile = matchMedia('(pointer:coarse)').matches
  const pixels = o.width * o.height,
    frames = Math.ceil((o.end - o.start) * o.fps - 1e-9)
  if (
    !Number.isInteger(o.width) ||
    !Number.isInteger(o.height) ||
    Math.min(o.width, o.height) < 1 ||
    Math.max(o.width, o.height) > 8192 ||
    pixels > (mobile ? 8388608 : 16777216)
  )
    return 'Reduce dimensions. Limit ' + (mobile ? '8.4' : '16.7') + ' MP and 8192 px per side.'
  if (groups[3]!.includes(f) && o.count * (s.project ? 76 : 60) > (mobile ? 10000000 : 23000000))
    return 'Code package is too large for this device. Lower the particle count.'
  if (groups[2]!.includes(f) && f !== 'GLB' && o.count > (mobile ? 100000 : 250000))
    return 'Text point data exceeds the memory budget. Reduce particles or use GLB.'
  if (o.count < 1 || o.count > s.a.sizes.length || !Number.isInteger(o.count))
    return 'Choose a valid particle count.'
  if (f === 'SVG' && o.count > 100000) return 'SVG is limited to 100,000 particles. Lower the count.'
  if (f === 'GIF' && pixels * frames > (mobile ? 32000000 : 96000000))
    return 'GIF exceeds the memory budget. Try Draft or shorten the range.'
  if (['MP4', 'WebM'].includes(f) && o.mbps * o.loops * (o.end - o.start) > 768)
    return 'Video estimate exceeds 96 MB. Reduce bitrate or duration.'
  if (
    !/^[a-zA-Z][\w-]{0,49}$/.test(o.name) ||
    !/^#[A-Za-z][\w-]{0,49}$/.test(o.selector) ||
    !/^[A-Z][A-Za-z0-9]{0,49}$/.test(o.component) ||
    ['React', 'ReactDOM'].includes(o.component) ||
    !/^\w[\w-]{0,49}$/.test(o.prefix)
  )
    return 'Use a simple name, #id selector, uppercase component and safe filename prefix.'
  return ''
}
export function capabilities() {
  const c = document.createElement('canvas'),
    gl = c.getContext('webgl2')
  const size = gl
    ? Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))
    : 0
  gl?.getExtension('WEBGL_lose_context')?.loseContext()
  const canvas = document.createElement('canvas')
  return {
    size,
    webp: canvas.toDataURL('image/webp').startsWith('data:image/webp'),
    download: 'download' in document.createElement('a') && !!URL.createObjectURL,
    canvas: typeof canvas.toBlob === 'function',
    record: ['webm', 'mp4']
      .filter((t) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported('video/' + t))
      .join(', '),
  }
}
