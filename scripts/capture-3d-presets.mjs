/* global process, URL, requestAnimationFrame, console */
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'

const base = process.env.DOTIFY_3D_URL ?? 'http://127.0.0.1:4174'
const output = new URL('../public/studies/3d/', import.meta.url)
mkdirSync(output, { recursive: true })
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1180, height: 760 }, deviceScaleFactor: 1 })
  const steps =
    'chrome planet orange-torus galaxy sculpture heart dna saturn cube tunnel knot wave organic minimal monochrome rgb type logo portrait orbital arabic arch'.split(
      ' ',
    )
  for (const id of process.argv.length > 2 ? process.argv.slice(2) : steps) {
    await page.goto(base + '/studio?space=3d&' + (id === 'arch' ? 'sample3d=' : 'preset3d=') + id)
    await page
      .locator('.three-readout')
      .filter({ hasText: /[\d,]+ particles/ })
      .first()
      .waitFor()
    await page.locator('.three-viewport[aria-busy=false]').waitFor()
    await page.locator('.three-environment').waitFor()
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    )
    const errors = await page.locator('.three-alert').allTextContents()
    if (errors.length) throw Error(id + ': ' + errors.join(', '))
    const art = await page.locator('.three-surface').screenshot({ scale: 'css' })
    execFileSync(
      'magick',
      [
        'png:-',
        '-resize',
        '460x390^',
        '-gravity',
        'center',
        '-extent',
        '460x390',
        '-quality',
        '83',
        new URL(id + '.webp', output).pathname,
      ],
      { input: art },
    )
    console.log(id, await page.locator('.three-environment').innerText())
  }
} finally {
  await browser.close()
}
