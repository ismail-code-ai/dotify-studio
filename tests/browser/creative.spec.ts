import { expect, test, type Page } from '@playwright/test'

const shots = process.env.CREATIVE_SHOTS
async function snapshot(page: Page, name: string) {
  if (shots) await page.screenshot({ path: `${shots}/${name}.png`, scale: 'css', animations: 'disabled' })
}
async function panel(page: Page, name: string) {
  await page.locator('.studio').waitFor()
  const button = page
    .getByRole('navigation', { name: 'Studio tools' })
    .getByRole('button', { name, exact: true })
  if ((await button.isVisible()) && (await button.getAttribute('aria-pressed')) !== 'true')
    await button.click()
}
const particle = (page: Page) => page.getByRole('img', { name: 'Converted image', exact: true })
async function signature(page: Page, label = 'Converted image') {
  const canvas = page.getByRole('img', { name: label, exact: true })
  if (!(await canvas.count())) return ''
  return await canvas.evaluate((el) => {
    const c = el as HTMLCanvasElement
    const data = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data
    let hash = 0
    let ink = 0
    for (let i = 3; i < data.length; i += 24) {
      if (data[i]) ink++
      hash = (Math.imul(hash, 31) + data[i]! + data[i - 3]!) | 0
    }
    return ink + ':' + hash
  })
}
async function hasInk(page: Page) {
  await expect(page.getByRole('region', { name: 'Particle preview' })).toHaveAttribute('aria-busy', 'false')
  await expect.poll(async () => Number((await signature(page)).split(':')[0])).toBeGreaterThan(50)
}

test('text workflow supports Unicode, native direction, font loading and editing history', async ({
  page,
}, info) => {
  const fontRequests: string[] = []
  page.on('request', (r) => {
    if (r.url().includes('/fonts/studio/')) fontRequests.push(r.url())
  })
  await page.goto('/studio')
  expect(fontRequests).toEqual([])
  await panel(page, 'Sources')
  await page.getByRole('button', { name: 'Text', exact: true }).click()
  await hasInk(page)
  const initial = await signature(page)
  await snapshot(page, info.project.name + '-english')
  const input = page.getByRole('textbox', { name: 'Custom text' })
  const font = page.getByRole('combobox', { name: 'Font family' })
  await font.selectOption('Cairo')
  await input.fill('تصميم بالنقاط\nÉdition 2026 · DOTIFY')
  await page.getByRole('combobox', { name: 'Text direction' }).selectOption('rtl')
  await expect(input).toHaveAttribute('dir', 'rtl')
  await expect.poll(() => fontRequests.some((url) => url.includes('cairo-arabic'))).toBe(true)
  await expect.poll(() => signature(page)).not.toBe(initial)
  await hasInk(page)
  await expect.poll(() => page.evaluate(() => document.fonts.check('700 48px Cairo', 'تصميم'))).toBe(true)
  expect(
    await page.evaluate(() => {
      const ctx = document.createElement('canvas').getContext('2d')!
      ctx.font = '700 80px Cairo'
      ctx.direction = 'rtl'
      return Math.abs(ctx.measureText('ببب').width - ctx.measureText('ب\u200cب\u200cب').width) > 5
    }),
  ).toBe(true)
  await snapshot(page, info.project.name + '-arabic-multiline')
  await panel(page, 'Canvas')
  await snapshot(page, info.project.name + '-arabic-canvas')
  await panel(page, 'Adjustments')
  const mixed = await signature(page)
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(page.getByRole('combobox', { name: 'Text direction' })).toHaveValue('auto')
  await page.getByRole('button', { name: 'Redo', exact: true }).click()
  await expect.poll(() => signature(page)).toBe(mixed)
  await page.getByRole('button', { name: 'Compare', exact: true }).click()
  await expect(page.getByRole('img', { name: 'Original image' })).toBeVisible()
  await expect(page.locator('.pixel-layer canvas')).toHaveCount(2)
  const boxes = await page
    .locator('.pixel-layer canvas')
    .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().toJSON()))
  expect(boxes[0]).toEqual(boxes[1])
  await page.getByRole('button', { name: 'Particles', exact: true }).click()
  await input.fill('ا'.repeat(361))
  await expect(input).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByRole('alert')).toContainText('360')
  await input.fill('')
  await expect.poll(() => signature(page)).toBe('0:0')
  await input.fill('Édition française\nŒuvre n° 3')
  await font.selectOption('Playfair Display')
  await hasInk(page)
  await page.getByRole('button', { name: 'Switch to light theme' }).click()
  await snapshot(page, info.project.name + '-french-light')
})

test('gallery opens editable shapes, geometry changes pixels, and visual presets load', async ({
  page,
}, info) => {
  await page.goto('/')
  await page.getByRole('link', { name: /Geometric Halftone Editable geometry/ }).click()
  await expect(page).toHaveURL(/creative=geometric-halftone/)
  await hasInk(page)
  await snapshot(page, info.project.name + '-geometry')
  await panel(page, 'Adjustments')
  await expect(page.getByRole('combobox', { name: 'Shape source' })).toHaveValue('Hexagon')
  const initial = await signature(page)
  await page.getByRole('spinbutton', { name: 'Number of sides' }).fill('8')
  await expect.poll(() => signature(page)).not.toBe(initial)
  await page.getByRole('combobox', { name: 'Shape source' }).selectOption('Heart')
  await expect(page.getByRole('spinbutton', { name: 'Number of sides' })).toHaveCount(0)
  await hasInk(page)
  await snapshot(page, info.project.name + '-heart')
  await panel(page, 'Styles')
  const preset = page.getByRole('button', { name: 'Spiral Galaxy', exact: true })
  await preset.click()
  await expect(preset).toHaveAttribute('aria-pressed', 'true')
  await expect
    .poll(() => preset.locator('img').evaluate((img) => (img as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0)
  await hasInk(page)
  await expect(page.getByRole('region', { name: 'Particle preview' })).toHaveAttribute('aria-busy', 'false')
  await expect.poll(async () => Number((await signature(page)).split(':')[0])).toBeGreaterThan(50)
  await expect(page.locator('.image-message')).toBeHidden()
  await snapshot(page, info.project.name + '-presets')
  await panel(page, 'Sources')
  await page.getByRole('button', { name: 'Images', exact: true }).click()
  await page.getByRole('button', { name: 'Astronaut', exact: true }).click()
  await expect(particle(page)).toBeVisible()
  await expect(page.locator('.file-info')).toContainText('astronaut.png')
})

test('transparent PNG and safe SVG logos fit and preserve color; unsafe SVG stays rejected', async ({
  page,
}, info) => {
  await page.goto('/studio')
  await panel(page, 'Sources')
  await page.getByRole('button', { name: 'Logos', exact: true }).click()
  const input = page.locator('input[type=file]')
  const png = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 600
    canvas.height = 240
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#e63d34'
    ctx.fillRect(90, 110, 90, 40)
    ctx.fillStyle = '#4e78fc'
    ctx.fillRect(205, 95, 50, 55)
    return canvas.toDataURL('image/png').split(',')[1]!
  })
  await input.setInputFiles({
    name: 'offset-symbol.png',
    mimeType: 'image/png',
    buffer: Buffer.from(png, 'base64'),
  })
  await hasInk(page)
  await panel(page, 'Adjustments')
  const logo = page.getByRole('combobox', { name: 'Logo conversion' })
  await logo.selectOption('Original color')
  await expect
    .poll(async () =>
      particle(page).evaluate((el) => {
        const c = el as HTMLCanvasElement
        const bytes = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data
        return bytes.some(
          (value, i) => i % 4 === 0 && value > 200 && bytes[i + 1]! < 90 && bytes[i + 3]! > 150,
        )
      }),
    )
    .toBe(true)
  const color = await signature(page)
  await logo.selectOption('Outline')
  await expect.poll(() => signature(page)).not.toBe(color)
  await panel(page, 'Sources')
  await page.getByRole('button', { name: 'DOTIFY wordmark', exact: true }).click()
  await expect(page.locator('.file-info')).toContainText('wordmark.svg')
  await hasInk(page)
  await page.getByRole('button', { name: 'Compare', exact: true }).click()
  await expect(page.locator('.pixel-layer canvas')).toHaveCount(2)
  await page.getByRole('button', { name: 'Particles', exact: true }).click()
  await snapshot(page, info.project.name + '-logo')
  await panel(page, 'Sources')
  await input.setInputFiles({
    name: 'blocked.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><script>x()</script></svg>',
    ),
  })
  await expect(page.getByRole('alert')).toContainText(/SVG/)
  await expect(page.locator('.file-info')).toContainText('wordmark.svg')
})

test('renders every catalog shape and every creative preset from the shared engine', async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== 'desktop-chromium',
    'Catalog iteration also runs with representative WebKit shape tests',
  )
  test.setTimeout(90000)
  await page.goto('/studio?creative=particle-wordmark')
  const families = page.getByRole('combobox', { name: 'Font family' })
  for (const family of await families.locator('option').allTextContents()) {
    await families.selectOption({ label: family })
    await hasInk(page)
    await expect(page.getByRole('alert')).toHaveCount(0)
  }
  await page.goto('/studio?creative=geometric-halftone')
  const selector = page.getByRole('combobox', { name: 'Shape source' })
  for (const shape of await selector.locator('option').allTextContents()) {
    const previous = await signature(page)
    const same = (await selector.inputValue()) === shape
    await selector.selectOption({ label: shape })
    if (!same && shape !== 'Sphere silhouette') await expect.poll(() => signature(page)).not.toBe(previous)
    await hasInk(page)
  }
  for (const id of [
    'particle-wordmark',
    'bold-dotted-type',
    'fine-typography',
    'retro-digital-type',
    'orange-typography',
    'arabic-particle-art',
    'arabic-outline',
    'minimal-dot-logo',
    'orbital-ring',
    'digital-heart',
    'geometric-halftone',
    'abstract-wave',
    'spiral-galaxy',
    'neon-geometry',
    'particle-flower',
    'minimal-silhouette',
  ]) {
    await page.goto('/studio?creative=' + id)
    await hasInk(page)
    await expect(page.locator('#source-panel .preset-tiles button[aria-pressed=true]')).toHaveCount(1)
  }
})
