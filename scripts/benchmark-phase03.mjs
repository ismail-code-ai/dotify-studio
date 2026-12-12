/* global document, Image, performance, earlier, latest, console, process */
import { execFileSync } from 'node:child_process'
import { URL } from 'node:url'
import { readFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { chromium, devices, webkit } from 'playwright'
import { resolve } from 'node:path'

const older = execFileSync('git', ['show', (process.env.DOTIFY_IMAGE_BASELINE ?? 'bdf9f0b') + ':src/engines/image.ts'], { encoding: 'utf8' })
const bundles = await Promise.all([
  build({
    stdin: { contents: older, resolveDir: resolve('src/engines'), loader: 'ts' },
    bundle: true,
    write: false,
    globalName: 'earlier',
    format: 'iife',
  }),
  build({
    stdin: {
      contents: `
    export { convert, defaults } from './src/engines/image'
    export { rasterSource } from './src/engines/rasterSources'
    export { creativePresets } from './src/presets/creative'
  `,
      resolveDir: '.',
      loader: 'ts',
    },
    bundle: true,
    write: false,
    globalName: 'latest',
    format: 'iife',
  }),
])
const image = 'data:image/png;base64,' + (await readFile('public/astronaut.png')).toString('base64')
for (const [type, mobile] of [
  [chromium, false],
  [webkit, true],
]) {
  const browser = await type.launch()
  try {
    const page = await browser.newPage(
      mobile ? devices['iPhone 13'] : { viewport: { width: 1440, height: 1000 } },
    )
    await page.route('http://dotify-local.test/**', async (route) => {
      const path = new URL(route.request().url()).pathname
      if (path === '/')
        return route.fulfill({ body: '<!doctype html><meta charset="utf-8">', contentType: 'text/html' })
      if (/^\/fonts\/studio\/[a-z0-9-]+\.woff2$/.test(path)) return route.fulfill({ path: 'public' + path })
      return route.abort()
    })
    await page.goto('http://dotify-local.test/')
    for (const bundle of bundles) await page.addScriptTag({ content: bundle.outputFiles[0].text })
    const report = await page.evaluate(
      async ({ image, mobile }) => {
        const source = new Image()
        source.src = image
        await source.decode()
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = 512
        const ctx = canvas.getContext('2d')
        ctx.drawImage(source, 0, 0, 512, 512)
        const photo = ctx.getImageData(0, 0, 512, 512)
        const median = (samples) =>
          Number(samples.sort((a, b) => a - b)[Math.floor(samples.length / 2)].toFixed(1))
        const settings = { ...earlier.defaults, spacing: 4 }
        for (const engine of [earlier, latest]) engine.convert(photo, settings, mobile)
        const before = [],
          after = []
        for (let i = 0; i < 9; i++) {
          for (const [engine, times] of i % 2
            ? [
                [latest, after],
                [earlier, before],
              ]
            : [
                [earlier, before],
                [latest, after],
              ]) {
            const start = performance.now()
            engine.convert(photo, settings, mobile)
            times.push(performance.now() - start)
          }
        }
        async function measure(id) {
          const preset = latest.creativePresets.find((item) => item.id === id)
          const timings = []
          for (let i = 0; i < 10; i++) {
            const start = performance.now()
            const pixels = await latest.rasterSource(preset.source, mobile)
            const result = latest.convert(
              pixels,
              { ...latest.defaults, ...preset.settings },
              mobile,
              undefined,
              true,
            )
            if (!result.count) throw Error('Missing particle data')
            if (i) timings.push(performance.now() - start)
          }
          return median(timings)
        }
        return {
          baselineImage: median(before),
          updatedImage: median(after),
          arabicWithMarks: await measure('arabic-particle-art'),
          hexagonWithMarks: await measure('geometric-halftone'),
        }
      },
      { image, mobile },
    )
    console.log(type.name(), JSON.stringify(report))
  } finally {
    await browser.close()
  }
}
