/* global window, URL, requestAnimationFrame, scrollTo, CanvasRenderingContext2D, performance */
import { chromium } from 'playwright'
import process from 'node:process'
import { writeFile } from 'node:fs/promises'
const browser = await chromium.launch({
  args: ['--disable-accelerated-2d-canvas', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'],
})
async function measure(baseURL) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, baseURL })
  try {
    await page.addInitScript(() => {
      const clear = CanvasRenderingContext2D.prototype.clearRect
      window.heroFrames = 0
      CanvasRenderingContext2D.prototype.clearRect = function (...args) {
        if (this.canvas.closest('.hero-sculpture')) window.heroFrames++
        return clear.apply(this, args)
      }
    })
    await page.goto('/')
    await page.waitForTimeout(700)
    const sample = await page.evaluate(async () => {
      const nav = performance.getEntriesByType('navigation')[0]
      const bytes = performance
        .getEntriesByType('resource')
        .filter((r) => r.name.endsWith('.js'))
        .reduce((s, r) => s + r.transferSize, 0)
      let callbacks = 0
      const start = performance.now(),
        first = window.heroFrames
      while (performance.now() - start < 2200) {
        await new Promise(requestAnimationFrame)
        callbacks++
      }
      const sec = (performance.now() - start) / 1000
      const heroFPS = (window.heroFrames - first) / sec
      const times = []
      for (const y of [240, 420, 560, 740, 560, 420, 240, 0]) {
        const t = performance.now()
        scrollTo(0, y)
        await new Promise(requestAnimationFrame)
        await new Promise(requestAnimationFrame)
        times.push(performance.now() - t)
      }
      return {
        transferredJS: bytes,
        load: nav.loadEventEnd,
        fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
        raf: callbacks / sec,
        heroFPS,
        scroll: times,
        heap: performance.memory.usedJSHeapSize,
      }
    })
    await page.goto('/studio')
    await page.waitForSelector('.studio .export-open')
    await page.waitForTimeout(400)
    const t0 = performance.now()
    await page.getByRole('button', { name: 'Zoom in', exact: true }).click()
    await page.getByText('115%', { exact: true }).first().waitFor()
    const t1 = performance.now()
    await page.locator('.export-open:visible').click()
    await page.locator('.ex canvas').waitFor()
    const t2 = performance.now()
    await page.locator('.ex-go').click()
    await page.getByRole('button', { name: 'Download', exact: true }).waitFor()
    return { ...sample, zoom: t1 - t0, dialog: t2 - t1, png: performance.now() - t2 }
  } finally {
    await page.context().close()
  }
}
const results = []
try {
  const [original, candidate] = process.argv.slice(2)
  for (let i = 0; i < 3; i++)
    for (const [key, url] of [
      ['phase06', original],
      ['phase07', candidate],
    ]) {
      results.push({ key, ...(await measure(url)) })
    }
  await writeFile(
    new URL('./measurements.json', import.meta.url),
    JSON.stringify({ browser: browser.version(), results }, null, 2) + '\n',
  )
} finally {
  await browser.close()
}
