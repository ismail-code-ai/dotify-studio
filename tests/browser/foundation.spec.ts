import { expect, test } from '@playwright/test'
import type { Locator } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'

async function canvasSignature(canvas: Locator) {
  return canvas.evaluate(element => {
    const node = element as HTMLCanvasElement
    const context = node.getContext('2d')
    if (!context) return { variation: 0, hash: 0 }
    const { data } = context.getImageData(0, 0, node.width, node.height)
    let hash = 0
    let variation = 0
    for (let index = 0; index < data.length; index += 16) {
      const value = data[index] ?? 0
      variation += Number(value !== data[0])
      hash = Math.imul(hash, 31) + value | 0
    }
    return { variation, hash }
  })
}

async function brightPixelCentroid(canvas: Locator) {
  return canvas.evaluate(element => {
    const node = element as HTMLCanvasElement
    const context = node.getContext('2d')
    if (!context) return { x: -1, y: -1 }
    const { data } = context.getImageData(0, 0, node.width, node.height)
    let count = 0
    let xTotal = 0
    let yTotal = 0
    for (let y = 0; y < node.height; y += 2) {
      for (let x = 0; x < node.width; x += 2) {
        if ((data[(y * node.width + x) * 4] ?? 0) <= 40) continue
        count++
        xTotal += x
        yTotal += y
      }
    }
    return { x: xTotal / (count * node.width), y: yTotal / (count * node.height) }
  })
}

async function assertNoOverflow(page: import('@playwright/test').Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
}

test('landing renders the portrait sequence, compares image pixels, and opens the studio', async ({ page }) => {
  const errors: string[] = []
  const external: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('request', request => {
    if (new URL(request.url()).origin !== 'http://127.0.0.1:4173') external.push(request.url())
  })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /Turn anything.*into particles/ })).toBeVisible()
  await expect(page.getByText('Original photograph', {exact:true})).toBeVisible()
  await assertNoOverflow(page)
  await page.getByRole('link', { name: /Try the demo/ }).click()
  const converted = page.getByRole('img', {name:'Converted image'})
  await expect.poll(async () => (await canvasSignature(converted)).variation).toBeGreaterThan(100)
  await page.getByRole('button', {name:'Compare',exact:true}).click()
  await expect(page.getByRole('img', {name:'Original image'})).toBeVisible()
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.getByRole('link', { name: /Start Creating/ }).click()
  await expect(page.getByRole('heading', { name: 'Workspace' })).toBeAttached()
  const artwork = page.getByRole('img', { name: 'Orbital bloom particle preview' })
  await expect(artwork).toBeVisible()
  await expect.poll(async () => {
    const { x, y } = await brightPixelCentroid(artwork)
    return x > 0.35 && x < 0.65 && y > 0.35 && y < 0.65
  }).toBe(true)
  expect(errors).toEqual([])
  expect(external).toEqual([])
})

test('preset navigation and live edits change rendered pixels and reset cleanly', async ({ page, isMobile }) => {
  // Hold the Canvas readback backend and parallax steady for the exact hash comparison.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value: function (this: HTMLCanvasElement, kind: string, options?: object) {
        return Reflect.apply(getContext, this, [kind, kind === '2d' ? { ...options, willReadFrequently: true } : options])
      },
    })
  })
  await page.goto('/presets')
  await page.getByRole('link', { name: /Double helix/ }).click()
  await expect(page).toHaveURL('/studio?preset=helix')
  const image = page.getByRole('img', { name: 'Double helix particle preview' })
  await page.evaluate(async () => { await document.fonts.ready })
  await expect.poll(async () => (await canvasSignature(image)).variation).toBeGreaterThan(100)
  const original = await canvasSignature(image)
  if (isMobile) await page.getByRole('button', { name: 'Adjustments' }).click()
  const particles = page.getByRole('slider', { name: 'Particle count' })
  await particles.fill('10000')
  await expect(page.getByText('10,000 points')).toBeVisible()
  await page.getByRole('button', { name: 'Cross', exact: true }).click()
  await expect.poll(async () => (await canvasSignature(image)).hash).not.toBe(original.hash)
  await page.getByRole('button', { name: 'Zoom in' }).click()
  await expect(page.getByLabel('Zoom', { exact: true })).toHaveText('115%')
  await page.getByRole('button', { name: 'Fit preview' }).click()
  await expect(page.getByLabel('Zoom', { exact: true })).toHaveText('100%')
  await page.getByRole('button', { name: 'Reset' }).click()
  await expect(particles).toHaveValue('6200')
  await expect(page.getByRole('button', { name: 'Circle', exact: true })).toHaveAttribute('aria-pressed', 'true')
  if (isMobile) await page.getByRole('button', { name: 'Canvas', exact: true }).click()
  await expect.poll(async () => (await canvasSignature(image)).hash).toBe(original.hash)
  await page.getByRole('button', { name: 'Expand preview' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Close preview' }).click()
  await expect(dialog).toBeHidden()
  if (isMobile) await page.getByRole('button', { name: 'Sources', exact: true }).click()
  await page.getByRole('button', { name: 'Standing wave' }).click()
  await expect(page.getByRole('img', { name: 'Standing wave particle preview' })).toBeVisible()
  await assertNoOverflow(page)
})

test('theme survives navigation and reload', async ({ page, isMobile }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Switch to light theme' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  if (isMobile) await page.getByRole('button', { name: 'Open navigation' }).click()
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Guide' }).click()
  await expect(page.getByRole('heading', { name: 'Studio guide' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.getByRole('button', { name: 'Switch to dark theme' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('reduced motion keeps the desktop artwork steady and tests 320px reflow', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.setViewportSize({ width: 320, height: 760 })
  await assertNoOverflow(page)
  const hero = page.getByRole('region', {name:'Scroll-driven particle study'})
  await expect(hero).toHaveAttribute('data-stage','1')
  await page.evaluate(()=>window.scrollTo(0,460))
  await expect(hero).toHaveAttribute('data-stage','1')
  await page.goto('/studio')
  await expect(page.getByRole('img', { name: 'Orbital bloom particle preview' })).toBeVisible()
  await assertNoOverflow(page)
})

test('capture landing and editor for visual review', async ({ page }, testInfo) => {
  const directory = process.env.DOTIFY_SCREENSHOTS
  test.skip(!directory, 'Set DOTIFY_SCREENSHOTS to capture visual QA images')
  if (!directory) return
  await mkdir(directory, { recursive: true })
  for (const [route, label, name] of [
    ['/', /white stippled planet/, 'landing'],
    ['/studio', 'Orbital bloom particle preview', 'studio'],
  ] as const) {
    await page.goto(route)
    if (route === '/') await expect(page.locator('.film-pin canvas:visible, .film-static:visible').first()).toBeVisible()
    else await expect.poll(async () => (await canvasSignature(page.getByRole('img', { name: label }))).variation).toBeGreaterThan(100)
    await page.screenshot({ path: join(directory, testInfo.project.name + '-' + name + '.png'), fullPage: name === 'landing', scale: 'css' })
  }
})
