import { GIFEncoder, quantize, applyPalette } from 'gifenc'
const encoder = GIFEncoder()
self.onmessage = ({ data: { pixels, o, last, delay } }) => {
  try {
    const transparent = o.mode === 'Transparent'
    if (o.dither)
      for (let i = 0; i < pixels.length; i += 4) {
        const change = (((i / 4) % 2) * 2 + (Math.floor(i / 4 / o.width) % 2) - 1.5) * 6
        for (let j = 0; j < 3; j++) pixels[i + j] += change
      }
    const format = transparent ? 'rgba4444' : 'rgb565'
    const palette = quantize(pixels, o.palette, { format, oneBitAlpha: true })
    const index = applyPalette(pixels, palette, format)
    const transparentIndex = palette.findIndex((c) => c[3] === 0)
    encoder.writeFrame(index, o.width, o.height, {
      palette,
      transparent: transparentIndex >= 0,
      transparentIndex: Math.max(0, transparentIndex),
      delay,
      repeat: o.loops === 0 ? 0 : o.loops === 1 ? -1 : o.loops - 1,
      dispose: 2,
    })
    if (last) encoder.finish()
    self.postMessage({ result: last ? encoder.bytes() : true })
  } catch (e) {
    self.postMessage({ error: String(e) })
  }
}
