import { fitLogo } from './logo'

export type Source = {
  name: string
  bytes: number
  width: number
  height: number
  pixels: ImageData
  compact: boolean
}

export function checkSize(width: number, height: number) {
  if (
    ![width, height].every((n) => Number.isSafeInteger(n) && n > 0 && n <= 12000) ||
    width * height > 32000000
  )
    throw Error('Invalid dimensions. Use up to 12,000 px per side and 32 megapixels.')
}

export function rasterHeader(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length)
  const tag = (start: number, length: number) => String.fromCharCode(...bytes.subarray(start, start + length))
  if (bytes.length >= 33 && tag(0, 8) === '\x89PNG\r\n\x1a\n' && tag(12, 4) === 'IHDR')
    return { type: 'image/png', width: view.getUint32(16), height: view.getUint32(20) }
  if (
    bytes.length >= 30 &&
    tag(0, 4) === 'RIFF' &&
    tag(8, 4) === 'WEBP' &&
    view.getUint32(4, true) + 8 === bytes.length
  ) {
    const type = 'image/webp'
    switch (tag(12, 4)) {
      case 'VP8X':
        return {
          type,
          width: 1 + (view.getUint32(24, true) & 0xffffff),
          height: 1 + (view.getUint32(26, true) >>> 8),
        }
      case 'VP8 ':
        return { type, width: view.getUint16(26, true) & 16383, height: view.getUint16(28, true) & 16383 }
      case 'VP8L': {
        const bits = view.getUint32(21, true)
        return { type, width: 1 + (bits & 16383), height: 1 + ((bits >>> 14) & 16383) }
      }
    }
  }
  if (tag(0, 2) === '\xff\xd8') {
    let pos = 2
    while (pos + 8 < bytes.length && bytes[pos] === 255) {
      pos++
      if (bytes[pos] === 255) continue
      const marker = view.getUint8(pos++)
      const length = view.getUint16(pos)
      if (length < 2 || length + pos > bytes.length || marker === 218) break
      if ([192, 193, 194].includes(marker) && length >= 8)
        return { type: 'image/jpeg', width: view.getUint16(pos + 5), height: view.getUint16(pos + 3) }
      pos += length
    }
  }
  return null
}

const tags = new Set('svg g rect circle ellipse path line polygon polyline title desc'.split(' '))
const attrs = new Set(
  'viewBox width height x y cx cy r rx ry x1 x2 y1 y2 points d transform fill stroke stroke-width stroke-linecap stroke-linejoin fill-rule opacity fill-opacity stroke-opacity id'.split(
    ' ',
  ),
)

function sanitize(text: string) {
  const unsafe = Error('Invalid or unsafe SVG. Use plain vector shapes with solid fills and strokes.')
  if (/<!DOCTYPE|<!ENTITY|<\?(?!xml\s)|&/i.test(text)) throw unsafe
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml')
  const root = doc.documentElement
  const elements = doc.getElementsByTagName('*')
  if (root.tagName !== 'svg' || elements.length > 5000) throw unsafe
  for (const node of Array.from(elements)) {
    if (!tags.has(node.tagName) || (node !== root && node.tagName === 'svg')) throw unsafe
    for (const { name, value } of Array.from(node.attributes)) {
      if (node === root && name === 'xmlns' && value === 'http://www.w3.org/2000/svg') continue
      if (!attrs.has(name) || /url|[\\/:]/i.test(value)) throw unsafe
      if (['fill', 'stroke'].includes(name) && !/^(#[a-f0-9]{3,8}|[a-z]+|rgba?\([0-9,.% ]+\))$/i.test(value))
        throw unsafe
    }
  }
  const box = root
    .getAttribute('viewBox')
    ?.trim()
    .split(/[ ,\s]+/)
    .map(Number)
  if (box && (box.length !== 4 || !box.every(Number.isFinite) || !(box[2]! > 0 && box[3]! > 0))) throw unsafe
  const dimension = (key: string, index: number) =>
    Math.round(Number(root.getAttribute(key)?.replace(/px$/, '') ?? box?.[index]))
  const width = dimension('width', 2)
  const height = dimension('height', 3)
  checkSize(width, height)
  root.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  root.setAttribute('width', String(width))
  root.setAttribute('height', String(height))
  return new Blob([new XMLSerializer().serializeToString(root)], { type: 'image/svg+xml' })
}

export async function decode(file: File, signal: AbortSignal, logo = false): Promise<Source> {
  if (!file.size || file.size > 20 * 1024 ** 2) throw Error('Choose a nonempty image up to 20 MB.')
  const bytes = new Uint8Array(await file.arrayBuffer())
  signal.throwIfAborted()
  const header = rasterHeader(bytes)
  if (logo && header && header.type !== 'image/png') throw Error('Choose a PNG or simple SVG for Logos.')
  let blob: Blob
  if (header) {
    checkSize(header.width, header.height)
    blob = file.slice(0, file.size, header.type)
  } else {
    if (bytes.length > 1024 ** 2 || !/^\s*</.test(new TextDecoder().decode(bytes.subarray(0, 128))))
      throw Error('Choose PNG, JPEG, WebP or a plain SVG up to 1 MB.')
    blob = sanitize(new TextDecoder().decode(bytes))
  }
  const url = URL.createObjectURL(blob)
  const image = new Image()
  const cancel = () => image.removeAttribute('src')
  signal.addEventListener('abort', cancel)
  try {
    image.src = url
    await image.decode().catch(() => {
      throw Error('Could not decode this image. Try a different file.')
    })
    signal.throwIfAborted()
    const { naturalWidth: width, naturalHeight: height } = image
    checkSize(width, height)
    const compact = matchMedia('(max-width: 820px)').matches || navigator.hardwareConcurrency <= 4
    const ratio = Math.min(1, (compact ? 900 : 1440) / Math.max(width, height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(width * ratio))
    canvas.height = Math.max(1, Math.round(height * ratio))
    const ctx = canvas.getContext('2d',{willReadFrequently:true})!
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const fitted = logo ? fitLogo(pixels) : pixels
    return {
      name: file.name,
      bytes: file.size,
      width: logo ? fitted.width : width,
      height: logo ? fitted.height : height,
      compact,
      pixels: fitted,
    }
  } finally {
    signal.removeEventListener('abort', cancel)
    cancel()
    URL.revokeObjectURL(url)
  }
}
