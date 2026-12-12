/* global window,document,requestAnimationFrame,performance */
import { chromium, webkit, devices } from 'playwright'
import { URL, fileURLToPath } from 'node:url'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
const dir = fileURLToPath(new URL('.', import.meta.url))
const folder = await mkdtemp(join(tmpdir(), 'dotify-qa-'))
try {
  for (const mobile of [false, true]) {
    const browser = await (mobile ? webkit : chromium).launch({
      args: mobile ? [] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    })
    const label = mobile ? 'phone' : 'desktop'
    const settings = mobile ? devices['iPhone 13'] : { viewport: { width: 1280, height: 800 } }
    try {
      const page = await browser.newPage({
        ...settings,
        recordVideo: { dir: folder, size: settings.viewport },
      })
      await page.goto(process.argv[2] || 'http://127.0.0.1:4174')
      await page.locator('.film-pin canvas').waitFor({ state: 'visible' })
      await page.waitForTimeout(700)
      const go = async (phase, ms) =>
        page.evaluate(
          async ({ phase, ms }) => {
            const range =
              document.querySelector('.film').offsetHeight - document.querySelector('.film-pin').offsetHeight
            const to = phase === 7 ? document.querySelector('#work').offsetTop : (phase * range) / 6
            const from = window.scrollY
            const t = performance.now()
            for (;;) {
              const elapsed = performance.now() - t
              const f = Math.min(1, elapsed / ms)
              window.scrollTo(0, Math.round(from + (to - from) * (0.5 - 0.5 * Math.cos(f * Math.PI))))
              if (f === 1) break
              await new Promise(requestAnimationFrame)
            }
          },
          { phase, ms },
        )
      const shot = async (scene) => {
        await page.waitForTimeout(600)
        await page.screenshot({ path: join(dir, label + '-' + scene + '.jpg'), quality: 88, scale: 'css' })
      }
      await shot('origin')
      for (const [i, scene] of ['burst', 'light', 'type'].entries()) {
        await go(i + 1, 1850)
        await shot(scene)
      }
      await page.waitForTimeout(1100)
      await go(1.65, 1900)
      await go(4, 3500)
      await shot('depth')
      await go(3, 1450)
      await go(5, 2900)
      await shot('motion')
      await go(7, 2400)
      await page.getByRole('button', { name: 'Compare', exact: true }).click()
      await page.getByRole('slider', { name: 'Comparison position' }).fill('65')
      await shot('lab')
      await page.waitForTimeout(750)
      const video = page.video()
      await page.context().close()
      await video.saveAs(join(dir, label + '.webm'))
    } finally {
      await browser.close()
    }
  }
} finally {
  await rm(folder, { recursive: true, force: true })
}
