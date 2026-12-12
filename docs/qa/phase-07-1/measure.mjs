/* global window, document, URL, requestAnimationFrame, scrollTo, CanvasRenderingContext2D, WebGL2RenderingContext, performance */
import { chromium } from 'playwright'
import process from 'node:process'
import { writeFile } from 'node:fs/promises'
const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-accelerated-2d-canvas'],
})
const results = []
try {
  for (let run = 0; run < 3; run++)
    for (const [index, url] of process.argv.slice(2).entries()) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
      await page.addInitScript(() => {
        window.draws = []
        const clear = CanvasRenderingContext2D.prototype.clearRect
        CanvasRenderingContext2D.prototype.clearRect = function (...args) {
          if (this.canvas.closest('.hero-sculpture')) window.draws.push(performance.now())
          return clear.apply(this, args)
        }
        const draw = WebGL2RenderingContext.prototype.drawArrays
        WebGL2RenderingContext.prototype.drawArrays = function (...args) {
          if (args[0] === this.POINTS && this.canvas.closest('.film-pin'))
            window.draws.push(performance.now())
          return draw.apply(this, args)
        }
      })
      await page.goto(url)
      await page.waitForFunction(() => window.draws.length > 0)
      await page.waitForTimeout(800)
      results.push({
        run,
        index,
        ...(await page.evaluate(async () => {
          const next = () => new Promise(requestAnimationFrame)
          const start = performance.now(),
            prior = window.draws.length
          let n = 0
          while (performance.now() - start < 2200) {
            await next()
            n++
          }
          const idleRaf = (n * 1000) / (performance.now() - start),
            idleDraws = window.draws.length - prior
          const scroll = []
          for (const y of [240, 420, 560, 740, 560, 420, 240, 0]) {
            const t = performance.now()
            scrollTo(0, y)
            await next()
            await next()
            scroll.push(performance.now() - t)
          }
          const frames = []
          let prev = await next()
          const offset = window.draws.length
          for (let i = 0; i < 50; i++) {
            scrollTo(0, Math.round(740 * Math.sin((i * Math.PI) / 50)))
            const now = await next()
            frames.push(now - prev)
            prev = now
          }
          const gl = document.querySelector('.film-pin canvas')?.getContext('webgl2')
          const info = gl?.getExtension('WEBGL_debug_renderer_info')
          return {
            idleRaf,
            idleDraws,
            scroll,
            frames,
            activeDraws: window.draws.length - offset,
            renderer: info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL),
            js: performance
              .getEntriesByType('resource')
              .filter((r) => r.name.endsWith('.js'))
              .reduce((s, r) => s + r.encodedBodySize, 0),
          }
        })),
      })
      await page.context().close()
    }
  await writeFile(
    new URL('measurements.json', import.meta.url),
    JSON.stringify({ browser: browser.version(), results }, null, 2) + '\n',
  )
} finally {
  await browser.close()
}
