/* global Image, ImageData, document, performance, console, baseline, current */
import { execFileSync } from 'node:child_process'
import { readFile, mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { chromium, webkit, devices } from 'playwright'

const oldSource = execFileSync('git', ['show', 'f31f9f5:src/engines/image.ts'], { encoding: 'utf8' })
const bundles = await Promise.all([
  build({
    stdin: { contents: oldSource, resolveDir: resolve('src/engines'), loader: 'ts' },
    bundle: true,
    write: false,
    format: 'iife',
    globalName: 'baseline',
  }),
  build({
    entryPoints: ['src/engines/image.ts'],
    bundle: true,
    write: false,
    format: 'iife',
    globalName: 'current',
  }),
])
const asset = 'data:image/png;base64,' + (await readFile('public/astronaut.png')).toString('base64')
await mkdir('docs/qa/phase-02-5', { recursive: true })
for (const [name, type, mobile] of [
  ['chromium', chromium, false],
  ['webkit-emulated', webkit, true],
]) {
  const browser = await type.launch()
  try {
    const page = await browser.newPage(
      mobile ? devices['iPhone 13'] : { viewport: { width: 1250, height: 600 } },
    )
    await page.setContent(
      '<style>body{background:#171615;color:#eee;font:15px system-ui;margin:14px}main{display:grid;grid-template-columns:repeat(3, minmax(0,1fr));gap:12px}canvas,img{display:block;width:100%;height:auto}figure{margin:0}figcaption{padding:8px 0}@media(max-width:500px){main{grid-template-columns:1fr}}</style><main/>',
    )
    for (const bundle of bundles) await page.addScriptTag({ content: bundle.outputFiles[0].text })
    const report = await page.evaluate(
      async ({ asset, mobile }) => {
        const image = new Image()
        image.src = asset
        await image.decode()
        const source = document.createElement('canvas')
        source.width = source.height = 512
        const ctx = source.getContext('2d')
        ctx.drawImage(image, 0, 0)
        const pixels = ctx.getImageData(0, 0, 512, 512)
        function show(content, title) {
          const figure = document.createElement('figure')
          const caption = document.createElement('figcaption')
          caption.textContent = title
          figure.append(content, caption)
          document.querySelector('main').append(figure)
        }
        show(image, 'Original · NASA / Eileen Collins')
        const options = { mode: 'RGB Particles', size: 93, spacing: 6, contrast: 106, gamma: 2.15 }
        const output = []
        for (const [engine, label] of [
          [baseline, 'Phase 02'],
          [current, 'Phase 02.5'],
        ]) {
          const settings = { ...engine.defaults, ...options }
          engine.convert(pixels, settings, mobile)
          const measurements = []
          let converted
          for (let i = 0; i < 7; i++) {
            const start = performance.now()
            converted = engine.convert(pixels, settings, mobile)
            measurements.push(performance.now() - start)
          }
          const result = document.createElement('canvas')
          result.width = converted.width
          result.height = converted.height
          const context = result.getContext('2d')
          context.putImageData(new ImageData(converted.data, converted.width, converted.height), 0, 0)
          context.globalCompositeOperation = 'destination-over'
          context.fillStyle = '#0b0b0b'
          context.fillRect(0, 0, result.width, result.height)
          let total = 0
          const raw = context.getImageData(0, 0, result.width, result.height).data
          for (let i = 0; i < raw.length; i += 4)
            total += 0.2126 * raw[i] + 0.7152 * raw[i + 1] + 0.0722 * raw[i + 2]
          output.push({
            label,
            medianMilliseconds: measurements.sort((a, b) => a - b)[3],
            meanLuma: total / (raw.length / 4),
          })
          show(result, label + ' · RGB particles')
        }
        return output
      },
      { asset, mobile },
    )
    console.log(name, JSON.stringify(report))
    await page.screenshot({ path: `docs/qa/phase-02-5/rgb-${name}.png`, fullPage: true, scale: 'css' })
  } finally {
    await browser.close()
  }
}
