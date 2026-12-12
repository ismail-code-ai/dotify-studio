import { test, expect, type Page } from '@playwright/test'
import { modes, looks } from '../../src/engines/image'

async function panel(page: Page, name: string) {
  if (page.viewportSize()!.width > 820) return
  const button = page.getByRole('button', { name, exact: true })
  if ((await button.getAttribute('aria-pressed')) !== 'true') await button.click()
}
async function fingerprint(page: Page) {
  return page.getByRole('img', { name: 'Converted image' }).evaluate((element) => {
    const canvas = element as HTMLCanvasElement
    const bytes = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data
    let hash = 0
    for (let i = 3; i < bytes.length; i += 68) hash = (Math.imul(hash, 31) + bytes[i]!) | 0
    return hash
  })
}
test('import a portrait, compare, edit and reset', async ({ page }, info) => {
  await page.goto('/studio')
  await page.locator('input[type=file]').waitFor({ state: 'attached' })
  await page.evaluate(() => {
    document.addEventListener('change', () => performance.mark('file-selected'), { once: true })
    const observer = new MutationObserver(() => {
      if (document.querySelector('canvas[aria-label="Converted image"]')) {
        observer.disconnect()
        requestAnimationFrame(() => requestAnimationFrame(() => performance.mark('preview-painted')))
      }
    })
    observer.observe(document.body, { childList: true, subtree: true })
  })
  await page.locator('input[type=file]').setInputFiles('public/astronaut.png')
  await expect.poll(() => fingerprint(page)).not.toBe(0)
  await page.waitForFunction(() => performance.getEntriesByName('preview-painted').length > 0)
  console.log(
    info.project.name,
    'PNG change to preview frames (ms)',
    await page.evaluate(() =>
      Math.round(performance.measure('elapsed', 'file-selected', 'preview-painted').duration),
    ),
  )
  const initial = await fingerprint(page)
  const directory = process.env.IMAGE_SHOTS
  for (const name of ['Particles', 'Original', 'Compare']) {
    await page.getByRole('button', { name, exact: true }).click()
    if (name === 'Compare') {
      const layers = await page
        .locator('.pixel-layer canvas')
        .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().toJSON()))
      expect(layers).toHaveLength(2)
      expect(layers[0]).toEqual(layers[1])
      await page.getByLabel('Comparison position').fill('42')
      await expect(page.locator('.checker')).toHaveCSS('clip-path', 'inset(0px 58% 0px 0px)')
    }
    if (directory)
      await page.screenshot({ path: directory + '/' + info.project.name + '-' + name + '.png', scale: 'css' })
  }
  await page.getByRole('button', { name: 'Particles', exact: true }).click()
  await panel(page, 'Adjustments')
  await page.getByRole('slider', { name: 'Dot density' }).fill('30')
  await expect.poll(() => fingerprint(page)).not.toBe(initial)
  await page.getByRole('button', { name: 'Reset', exact: true }).click()
  await expect.poll(() => fingerprint(page)).toBe(initial)
  for (const mode of modes.slice(1)) {
    const before = await fingerprint(page)
    await page.getByLabel('Processing mode').selectOption(mode)
    await expect.poll(() => fingerprint(page)).not.toBe(before)
  }
  await panel(page, 'Styles')
  for (const name of Object.keys(looks)) {
    const preset = page.getByRole('button', { name, exact: true })
    await preset.click()
    await expect(preset).toHaveAttribute('aria-pressed', 'true')
  }
  await panel(page, 'Canvas')
  await page.getByRole('button', { name: 'Expand preview' }).click()
  await expect(page.getByRole('dialog').locator('canvas')).toBeVisible()
})
test('safe SVG, malformed input, forbidden resources, replacement and removal', async ({ page }) => {
  const requests: string[] = []
  await page.route('https://example.org/**', (route) => {
    requests.push(route.request().url())
    return route.abort()
  })
  await page.goto('/studio')
  const picker = page.locator('input[type=file]')
  await panel(page, 'Sources')
  await page.getByRole('button', { name: 'Summit' }).click()
  await expect(page.locator('.file-info')).toContainText('900 × 600')
  await expect.poll(() => fingerprint(page)).not.toBe(0)
  for (const svg of [
    'invalid',
    '<svg><path></svg>',
    '<svg onload="alert(1)"/>',
    '<svg><script>alert(1)</script></svg>',
    '<svg><image href="https://example.org/a"/></svg>',
    '<svg><style>@import "https://example.org";</style></svg>',
  ]) {
    await picker.setInputFiles({ name: 'bad.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(svg) })
    await expect(page.getByRole('alert')).toBeVisible()
    await page.getByRole('button', { name: 'Dismiss' }).click()
  }
  expect(requests).toEqual([])
  const corrupt = Buffer.alloc(40)
  corrupt.write('89504e470d0a1a0a0000000d494844520000001000000010', 'hex')
  await picker.setInputFiles({ name: 'broken.png', mimeType: 'image/png', buffer: corrupt })
  await expect(page.getByRole('alert')).toContainText('Could not decode')
  await expect(page.locator('.file-info')).toContainText('900 × 600')
  await picker.setInputFiles({
    name: 'test.webp',
    mimeType: 'image/webp',
    buffer: Buffer.from(
      'UklGRkwAAABXRUJQVlA4IEAAAABQAwCdASoYABIAPpFCnEolo6KhqAgAsBIJZQDGqoAAQFEcAAD+7qY//sWctgXj//ucD/ucD/ucD+NspCdnCgAA',
      'base64',
    ),
  })
  await expect(page.locator('.file-info')).toContainText('24 × 18')
  await expect.poll(() => fingerprint(page)).not.toBe(0)
  await panel(page, 'Sources')
  await page.getByRole('button', { name: 'Remove image' }).click()
  await expect(page.getByRole('img', { name: /Orbital bloom particle preview/ })).toBeVisible()
})
test('drop JPEG and transparent PNG with preserved color', async ({ page }) => {
  await page.goto('/studio')
  await page.locator('.studio').waitFor()
  for (const format of ['jpeg', 'png']) {
    await page.evaluate(async (format) => {
      const canvas = document.createElement('canvas')
      canvas.width = 80
      canvas.height = 40
      const ctx = canvas.getContext('2d')!
      ctx.fillStyle = '#ef8611'
      ctx.fillRect(0, 0, 40, 40)
      const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), 'image/' + format))
      const transfer = new DataTransfer()
      transfer.items.add(new File([blob], 'drop.' + format))
      document
        .querySelector('.studio')!
        .dispatchEvent(new DragEvent('drop', { dataTransfer: transfer, bubbles: true }))
    }, format)
    await expect(page.locator('.file-info')).toContainText('drop.' + format)
    await expect.poll(() => fingerprint(page)).not.toBe(0)
  }
  await panel(page, 'Adjustments')
  await page.locator('summary').filter({ hasText: /^Color$/ }).click()
  await page.getByLabel('Original image colors').check()
  await page.getByLabel('Transparent background').check()
  await expect
    .poll(() =>
      page.locator('.pixel-layer canvas').evaluate((el) => {
        const c = el as HTMLCanvasElement
        const ctx = c.getContext('2d')!
        return [ctx.getImageData(3, 3, 1, 1).data[0], ctx.getImageData(c.width - 4, 3, 1, 1).data[3]]
      }),
    )
    .toEqual([239, 0])
})
