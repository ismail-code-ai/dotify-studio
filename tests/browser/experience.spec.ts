import { expect, test, type Page } from '@playwright/test'

const shots = process.env.EXPERIENCE_SHOTS
const adjustments = (page: Page) => page.getByRole('button', { name: 'Adjustments', exact: true })

async function image(page: Page, file = 'public/astronaut.png') {
  await page.goto('/studio')
  await page.locator('input[type=file]').setInputFiles(file)
  await expect(page.getByRole('img', { name: 'Converted image' })).toBeVisible()
}
async function openAdjustments(page: Page) {
  if (await adjustments(page).isVisible()) await adjustments(page).click()
}
async function shot(page: Page, name: string) {
  if (shots) await page.screenshot({ path: `${shots}/${name}.png`, scale: 'css' })
}

test('scroll reverses, gallery opens a real source and demo hands off image and settings', async ({
  page,
}, info) => {
  await page.goto('/')
  const hero = page.locator('.hero-story')
  await expect(hero).toHaveAttribute('data-stage', '0')
  await shot(page, info.project.name + '-landing-dark')
  await page.evaluate(() => window.scrollTo(0, Math.round(innerHeight * 2.5)))
  await expect.poll(async () => Number(await hero.getAttribute('data-stage'))).toBeGreaterThanOrEqual(3)
  await page.evaluate(() => window.scrollTo(0, 0))
  await expect(hero).toHaveAttribute('data-stage', '0')
  await page.getByRole('link', { name: /Dotify type study/ }).click()
  await expect(page.locator('.file-info')).toContainText('wordmark.svg')
  await expect(page.getByRole('img', { name: 'Converted image' })).toBeVisible()
  await page.getByRole('button', { name: 'Compare', exact: true }).click()
  await page.getByRole('slider', { name: 'Comparison position' }).fill('61')
  await page.getByRole('combobox', { name: 'Particle style' }).selectOption('RGB Particles')
  await page.getByRole('slider', { name: 'Demo density' }).fill('63')
  await page.locator('.demo-workspace').scrollIntoViewIfNeeded()
  await shot(page, info.project.name + '-demo')
  await page.getByRole('button', { name: 'Continue in Studio' }).click()
  await expect(page).toHaveURL(/\/studio$/)
  await expect(page.getByRole('img', { name: 'Converted image' })).toBeVisible()
  await openAdjustments(page)
  await expect(page.getByRole('slider', { name: 'Dot density', exact: true })).toHaveValue('63')
  await expect(page.getByRole('combobox', { name: 'Processing mode' })).toHaveValue('RGB Particles')
})

test('sheets, history, enhancement, crop and masking', async ({ page }, info) => {
  await image(page, 'public/portrait.jpg')
  const mobile = await adjustments(page).isVisible()
  await shot(page, info.project.name + '-canvas-dark')
  if (mobile) {
    await page.getByRole('button', { name: 'Sources', exact: true }).click()
    await shot(page, info.project.name + '-sources-half')
    const handle = page.getByRole('button', { name: 'Expand panel', exact: true })
    const box = await handle.boundingBox()
    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2)
    await page.mouse.down()
    await page.mouse.move(box!.x + box!.width / 2, box!.y - 45, { steps: 5 })
    await page.mouse.up()
    await expect(page.locator('.workspace')).toHaveAttribute('data-tall', 'true')
    await shot(page, info.project.name + '-sources-full')
    await page.getByRole('button', { name: 'Half expand panel' }).click()
    await expect(page.locator('.workspace')).toHaveAttribute('data-tall', 'false')
    await page.getByRole('button', { name: 'Styles', exact: true }).click()
  }
  await shot(page, info.project.name + '-styles')
  await page.getByRole('button', { name: 'Fine Color Dots', exact: true }).click()
  await openAdjustments(page)
  const density = page.getByRole('slider', { name: 'Dot density', exact: true })
  await density.fill('65')
  await density.fill('60')
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(density).toHaveValue('100')
  await page.getByRole('button', { name: 'Redo', exact: true }).click()
  await expect(density).toHaveValue('60')
  await page.keyboard.press('Control+z')
  await expect(density).toHaveValue('100')
  await page.getByRole('button', { name: 'Auto Enhance' }).click()
  await expect(page.getByRole('combobox', { name: 'Particle sizing' })).toHaveValue('Detail-aware')
  await page.getByRole('button', { name: 'Show before enhancement' }).click()
  await page.getByRole('button', { name: 'Show enhanced' }).click()
  await expect(page.locator('.image-message')).toBeHidden()
  await shot(page, info.project.name + '-adjustments-dark')
  await page.getByText('Image preparation', { exact: true }).click()
  await page.getByRole('button', { name: 'Rotate right' }).click()
  await page.getByRole('button', { name: 'Flip horizontal' }).click()
  await page.getByRole('combobox', { name: 'Crop aspect ratio' }).selectOption('1')
  await page.getByRole('button', { name: 'Erase mask' }).click()
  const original = page.getByRole('img', { name: 'Original image' })
  await expect
    .poll(() => original.evaluate((el) => (el as HTMLCanvasElement).width / (el as HTMLCanvasElement).height))
    .toBe(1)
  if (mobile) await page.getByRole('button', { name: 'Canvas', exact: true }).click()
  const box = await original.boundingBox()
  await page.mouse.move(box!.x + box!.width * 0.45, box!.y + box!.height * 0.5)
  await page.mouse.down()
  await page.mouse.move(box!.x + box!.width * 0.56, box!.y + box!.height * 0.5, { steps: 5 })
  await page.mouse.up()
  await expect
    .poll(() =>
      original.evaluate((el) => {
        const canvas = el as HTMLCanvasElement
        return canvas.getContext('2d')!.getImageData(canvas.width / 2, canvas.height / 2, 1, 1).data[3]
      }),
    )
    .toBe(0)
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect
    .poll(() =>
      original.evaluate((el) => {
        const canvas = el as HTMLCanvasElement
        return canvas.getContext('2d')!.getImageData(canvas.width / 2, canvas.height / 2, 1, 1).data[3]
      }),
    )
    .toBe(255)
  await page.getByRole('button', { name: 'Switch to light theme' }).click()
  await page.getByRole('button', { name: 'Compare', exact: true }).click()
  await shot(page, info.project.name + '-compare-light')
  if (mobile) await openAdjustments(page)
  await shot(page, info.project.name + '-adjustments-light')
  await page.goto('/')
  await expect(page.locator('.film-pin canvas:visible, .film-static:visible').first()).toBeVisible()
  await shot(page, info.project.name + '-landing-light')
})

test('portrait and landscape matrix keep controls reachable and image fitted', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await image(page, 'public/studies/automotive.svg')
  for (const width of [320, 375, 390, 430, 768, 1024, 1440, 1920])
    for (const height of [940, 345]) {
      await page.setViewportSize({ width, height })
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
        .toBeLessThanOrEqual(width)
      const bounds = await page.locator('.image-frame').boundingBox()
      expect(bounds!.height).toBeGreaterThan(28)
      expect(bounds!.width / bounds!.height).toBeCloseTo(640 / 480, 1)
      const fit = await page.getByRole('button', { name: 'Fit preview' }).boundingBox()
      expect(fit!.y + fit!.height).toBeLessThanOrEqual(height)
      if (width <= 820) {
        await adjustments(page).click()
        await expect(page.getByRole('slider', { name: 'Dot density', exact: true })).toBeVisible()
        const nav = await page.getByRole('navigation', { name: 'Studio tools' }).boundingBox()
        expect(nav!.y + nav!.height).toBeLessThanOrEqual(height)
        await page.getByRole('button', { name: 'Canvas', exact: true }).click()
      }
    }
  await page.goto('/')
  for (const width of [320, 375, 390, 430, 768, 1024, 1440, 1920])
    for (const height of [940, 345]) {
      await page.setViewportSize({ width, height })
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
        .toBeLessThanOrEqual(width)
    }
})

test('touch pinch, pan and double-tap fit', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Native touch sequences use Chromium CDP')
  await page.setViewportSize({ width: 390, height: 750 })
  await image(page)
  const session = await page.context().newCDPSession(page)
  await session.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 })
  const frame = await page.locator('.image-frame').boundingBox()
  const x = frame!.x + frame!.width / 2,
    y = frame!.y + frame!.height / 2
  const touch = async (
    type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel',
    points: { x: number; y: number; id: number }[],
  ) => session.send('Input.dispatchTouchEvent', { type, touchPoints: points })
  await touch('touchStart', [
    { x: x - 40, y, id: 1 },
    { x: x + 40, y, id: 2 },
  ])
  await touch('touchMove', [
    { x: x - 68, y, id: 1 },
    { x: x + 68, y, id: 2 },
  ])
  await touch('touchEnd', [])
  await expect(page.getByLabel('Zoom', { exact: true })).not.toHaveText('100%')
  const before = await page.locator('.image-frame').getAttribute('style')
  await touch('touchStart', [{ x, y, id: 1 }])
  await touch('touchMove', [{ x: x + 33, y: y + 12, id: 1 }])
  await touch('touchCancel', [])
  await expect(page.locator('.image-frame')).not.toHaveAttribute('style', before!)
  for (let count = 0; count < 2; count++) {
    await touch('touchStart', [{ x, y, id: 1 }])
    await touch('touchEnd', [])
  }
  await expect(page.getByLabel('Zoom', { exact: true })).toHaveText('100%')
})
