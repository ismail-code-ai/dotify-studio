/* global MutationObserver, setTimeout, document, performance, console, process, requestAnimationFrame, HTMLInputElement, Event */
import { chromium } from 'playwright'
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] })
const base = process.env.DOTIFY_3D_URL ?? 'http://127.0.0.1:4174'
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  for (const id of [22, 17, 6, 26]) {
    await page.goto(base + '/studio?motion=' + id)
    await page.waitForSelector('.mo-view[data-time]')
    for (const count of [10000, 25000, 50000, 100000, 250000, 500000]) {
      const start = Date.now()
      await page.locator('.mo-left input[aria-label="Particles"]').fill(String(count))
      await page.waitForSelector('.mo-view[data-count="' + count + '"]')
      const ready = Date.now() - start
      const result = await page.evaluate(async (id) => {
        const slider = document.querySelector('[aria-label=Playhead]')
        const scroll = document.querySelector('.mo-scroll')
        const host = document.querySelector('.mo-view')
        const raf = () => new Promise((resolve) => requestAnimationFrame(resolve))
        const samples = []
        for (let run = 0; run < 3; run++) {
          for (let k = 1; k <= 10; k++) {
            const t = (run % 2 ? 11 - k : k) * 0.5
            await raf()
            const start = performance.now()
            if (id === 26) scroll.scrollTop = 300 * t
            else {
              Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(slider, t)
              slider.dispatchEvent(new Event('input', { bubbles: true }))
            }
            while (Math.abs(Number(host.dataset.time) - t) > 0.001 && performance.now() - start < 2000)
              await raf()
            if (Math.abs(Number(host.dataset.time) - t) > 0.001) throw Error('missed seek '+[id,t,host.dataset.time,slider.value])
            samples.push(performance.now() - start)
          }
        }
        samples.sort((a, b) => a - b)
        return {
          matchMs: Number(host.querySelector('canvas').dataset.match),
          median: samples[15],
          p95: samples[28],
          heap: performance.memory?.usedJSHeapSize,
          draws: host.dataset.draws,
          geometry: host.dataset.geometry,
        }
      }, id)
      let playback
      if (id !== 26 && count <= 50000) {
        await page.getByRole('button', { name: 'Play', exact: true }).click()
        playback = await page.evaluate(async () => {
          const host = document.querySelector('.mo-view')
          const intervals = []
          let previous = performance.now()
          const observer = new MutationObserver(() => {
            const now = performance.now()
            intervals.push(now - previous)
            previous = now
          })
          observer.observe(host, { attributes: true, attributeFilter: ['data-time'] })
          await new Promise((resolve) => setTimeout(resolve, 2000))
          observer.disconnect()
          intervals.sort((a, b) => a - b)
          return {
            fps: intervals.length / 2,
            medianFrame: intervals[Math.floor(intervals.length / 2)],
            p95Frame: intervals[Math.floor(intervals.length * 0.95)],
            overBudget: intervals.filter((t) => t > 25).length,
            finalCount: host.dataset.count,
          }
        })
        await page.getByRole('button', { name: 'Pause', exact: true }).click()
      }
      console.log(JSON.stringify({ id, count, ready, ...result, playback }))
    }
  }
} finally {
  await browser.close()
}
