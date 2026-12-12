import { createServer } from 'node:http'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { Buffer } from 'node:buffer'

const bundle = await build({
  stdin: {
    contents: `
    export { rasterSource } from './src/engines/rasterSources'
    export { convert, defaults } from './src/engines/image'
    export { creativePresets } from './src/presets/creative'
  `,
    resolveDir: '.',
    loader: 'ts',
  },
  bundle: true,
  write: false,
  globalName: 'creative',
  format: 'iife',
})
const browser = await chromium.launch()
const page = await browser.newPage()
const server = createServer(async (request, response) => {
  if (request.url === '/') return response.end('<!doctype html><meta charset="utf-8">')
  if (!/^\/fonts\/studio\/[a-z0-9-]+\.woff2$/.test(request.url ?? '')) {
    response.writeHead(404).end()
    return
  }
  try {
    response.writeHead(200, { 'Content-Type': 'font/woff2' }).end(await readFile('public' + request.url))
  } catch {
    response.end()
  }
})
/* global creative, ImageData, document */
try {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  await page.goto('http://127.0.0.1:' + server.address().port)
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  const thumbnails = await page.evaluate(async () => {
    const images = []
    for (const preset of creative.creativePresets) {
      const pixels = await creative.rasterSource(preset.source, true)
      const settings = { ...creative.defaults, ...preset.settings }
      const result = creative.convert(pixels, settings, true)
      const render = document.createElement('canvas')
      render.width = result.width
      render.height = result.height
      render.getContext('2d').putImageData(new ImageData(result.data, result.width, result.height), 0, 0)
      const canvas = document.createElement('canvas')
      canvas.width = 480
      canvas.height = 360
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = settings.background
      ctx.fillRect(0, 0, 480, 360)
      ctx.drawImage(render, 0, 0, 480, 360)
      images.push([preset.id, canvas.toDataURL('image/webp', 0.88).split(',')[1]])
    }
    return images
  })
  await mkdir('public/studies/creative', { recursive: true })
  for (const [id, data] of thumbnails)
    await writeFile(`public/studies/creative/${id}.webp`, Buffer.from(data, 'base64'))
} finally {
  server.close()
  await browser.close()
}
