import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { unzipSync } from 'fflate'
async function open(page: Page, motion = false) {
  await page.goto(motion ? '/studio?motion=6' : '/studio')
  if (motion) await page.waitForSelector('.mo-view[data-count]')
  await page.locator(motion ? '.motion .export-open' : '.export-open:visible').click()
  const d = page.locator('.ex')
  await expect(d).toBeVisible()
  return {
    d,
    click: (name: string) => d.getByRole('button', { name, exact: true }).click(),
    field: (name: string) => d.getByLabel(name, { exact: true }),
  }
}
async function save(page: Page) {
  const d = page.locator('.ex')
  await d.locator('.ex-go').click()
  const download = page.waitForEvent('download')
  await d.getByRole('button', { name: 'Download', exact: true }).click({ timeout: 15000 })
  return readFile(await (await download).path())
}
test('custom transparent PNG, JPEG, WebP support and projected SVG', async ({ page }) => {
  test.setTimeout(80000)
  const { d, field, click } = await open(page)
  expect(await d.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  await field('Width').fill('8200')
  await expect(d.locator('.ex-go')).toBeDisabled()
  for (const name of ['PNG', 'JPEG', 'WebP', 'SVG']) {
    await click(name)
    if (name === 'WebP' && (await d.locator('.ex-go').isDisabled())) {
      await expect(d.getByRole('status')).toContainText('unavailable')
      continue
    }
    await field('Width').fill('240')
    await field('Height').fill('180')
    if (name === 'PNG') await field('Background').selectOption('Transparent')
    const bytes = await save(page)
    if (name === 'SVG') {
      expect(
        await page.evaluate(
          (text) =>
            new DOMParser().parseFromString(text, 'image/svg+xml').querySelectorAll('svg path').length,
          bytes.toString(),
        ),
      ).toBeGreaterThan(100)
      continue
    }
    const pixels = await page.evaluate(
      async (data) => {
        const img = new Image()
        img.src = 'data:image/' + data.type + ';base64,' + data.text
        await img.decode()
        const c = document.createElement('canvas')
        c.width = 240
        c.height = 180
        const ctx = c.getContext('2d')!
        ctx.drawImage(img, 0, 0)
        const alpha = ctx.getImageData(0, 0, 240, 180).data.filter((_, i) => i % 4 === 3)
        return [img.width, img.height, alpha.some((a) => a === 0), alpha.some((a) => a > 0)]
      },
      { type: name.toLowerCase(), text: bytes.toString('base64') },
    )
    expect(pixels).toEqual([240, 180, name === 'PNG', true])
  }
})
test('motion cancellation, ZIP manifest, project validation and reimport', async ({ page }) => {
  test.setTimeout(80000)
  const { d, click, field } = await open(page, true)
  await click('Animation & video')
  await click('Export')
  await expect(d.locator('progress')).toBeVisible()
  await click('Cancel')
  await expect(d.getByRole('status')).toContainText('Cancelled')
  await click('PNG sequence')
  await field('Width').fill('160')
  await field('Height').fill('160')
  await field('End (s)').fill('0.125')
  const files = unzipSync(await save(page))
  expect(Object.keys(files)).toHaveLength(4)
  expect(files['frame-000003.png']![0]).toBe(137)
  expect(JSON.parse(new TextDecoder().decode(files['manifest.json'])).frames).toBe(3)
  await click('Project files')
  const buffer = await save(page)
  const load = (buffer: Buffer) =>
    d.locator('[type=file]').setInputFiles({ name: 'import.dotify', mimeType: 'application/json', buffer })
  await load(Buffer.from('{"version":2}'))
  await expect(d.getByRole('status')).toContainText('Unsupported')
  await load(buffer)
  await expect(d.getByRole('status')).toContainText('Imported Motion')
  await click('Edit imported timeline')
  await expect(d).toHaveCount(0)
})
test('video capability and actual stream metadata', async ({ page }) => {
  test.setTimeout(80000)
  const { d, click, field } = await open(page, true)
  await click('Animation & video')
  for (const format of ['WebM', 'MP4']) {
    await click(format)
    await field('Width').fill('256')
    await field('Height').fill('256')
    await field('End (s)').fill('0.25')
    await expect(d.getByRole('status')).not.toContainText('Checking')
    if (await d.locator('.ex-go').isDisabled()) {
      await expect(d.getByRole('status')).toContainText('unavailable')
      continue
    }
    const result = await save(page)
    expect(format === 'MP4' ? result.toString('ascii', 4, 8) : result.toString('hex', 0, 4)).toBe(
      format === 'MP4' ? 'ftyp' : '1a45dfa3',
    )
    const duration = await page.evaluate(
      async ({ type, data }) => {
        const v = document.createElement('video')
        v.src = 'data:video/' + type + ';base64,' + data
        await new Promise((resolve, reject) => {
          v.onloadedmetadata = resolve
          v.onerror = reject
        })
        return v.duration
      },
      { type: format.toLowerCase(), data: result.toString('base64') },
    )
    expect(duration).toBeCloseTo(0.25, 2)
  }
})

test('GIF contains frames and generated React package renders isolated preview', async ({ page }) => {
  test.setTimeout(75000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const { d, click, field } = await open(page, true)
  await click('Animation & video')
  await field('Width').fill('160')
  await field('Height').fill('160')
  await field('End (s)').fill('0.25')
  const gif = await save(page)
  expect(gif.toString('ascii', 0, 6)).toMatch(/^GIF8/)
  expect(gif.toString('hex').split('21f904')).toHaveLength(4)
  expect(
    await page.evaluate(async (text) => {
      const img = new Image()
      img.src = 'data:image/gif;base64,' + text
      await img.decode()
      return img.naturalWidth
    }, gif.toString('base64')),
  ).toBe(160)
  await click('Developer code')
  await click('React TS')
  await field('Particles').fill('1000')
  const files = unzipSync(await save(page))
  expect(new TextDecoder().decode(files['src/ParticleArt.tsx'])).toContain('player.dispose()')
  await expect(d.locator('iframe')).toHaveAttribute('sandbox', 'allow-scripts')
  await expect(page.frameLocator('.ex iframe').locator('canvas')).toBeVisible()
  await click('Close export')
  await expect(page.locator('.ex iframe')).toHaveCount(0)
})
