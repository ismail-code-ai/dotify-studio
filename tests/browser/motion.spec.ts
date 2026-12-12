import { test, expect, type Page } from '@playwright/test'
const view = (page: Page) => page.locator('.mo-view')
const button = (page: Page, name: string) =>
  page.locator('.motion').getByRole('button', { name, exact: true })
async function open(page: Page, id = 6) {
  await page.goto('/studio?motion=' + id)
  await expect(view(page)).toHaveAttribute('data-count', /\d+/, { timeout: 15000 })
}
async function hash(page: Page) {
  return page.locator('.mo-view canvas:visible').evaluate((el) => {
    const c = document.createElement('canvas')
    c.width = 180
    c.height = 150
    const ctx = c.getContext('2d')!
    ctx.drawImage(el as HTMLCanvasElement, 0, 0, 180, 150)
    const data = ctx.getImageData(0, 0, 180, 150).data
    let h = 0
    for (let i = 0; i < data.length; i += 4) h = (Math.imul(31, h) + data[i]!) | 0
    return h
  })
}
test('motion playback, reverse, seek, history and cleanup', async ({ page }) => {
  await open(page)
  const initial = await hash(page)
  expect(initial).not.toBe(0)
  await button(page, 'Play').click()
  await expect.poll(() => hash(page)).not.toBe(initial)
  await button(page, 'Pause').click()
  await expect(button(page, 'Play')).toBeVisible()
  const paused = await hash(page)
  await page.waitForTimeout(150)
  expect(await hash(page)).toBe(paused)
  await button(page, 'End').click()
  await expect(view(page)).toHaveAttribute('data-time', '6')
  const end = await hash(page)
  await button(page, 'Reverse').click()
  await expect.poll(() => hash(page)).not.toBe(end)
  await button(page, 'Beginning').click()
  await expect(view(page)).toHaveAttribute('data-time', '0')
  await button(page, 'Next frame').click()
  await expect.poll(async () => Number(await view(page).getAttribute('data-time'))).toBeCloseTo(1 / 60)
  await button(page, '＋ Track').click()
  await expect(page.locator('.mo-lane')).toHaveCount(2)
  await button(page, 'Undo motion').click()
  await expect(page.locator('.mo-lane')).toHaveCount(1)
  await button(page, 'Redo motion').click()
  await expect(page.locator('.mo-lane')).toHaveCount(2)
  await button(page, '← Studio').click()
  await expect(view(page)).toHaveCount(0)
})
test('scroll holds and reproduces pixels on reverse with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, 26)
  const scroll = async (n: number) => {
    await page.locator('.mo-scroll').evaluate((el, n) => (el.scrollTop = n), n)
    await expect.poll(async () => Number(await view(page).getAttribute('data-time'))).toBeCloseTo(n / 300, 6)
  }
  const y = (await view(page).boundingBox())!.y
  await scroll(900)
  const mid = await hash(page)
  await page.waitForTimeout(200)
  expect(await hash(page)).toBe(mid)
  await scroll(1500)
  expect(await hash(page)).not.toBe(mid)
  await scroll(900)
  expect(await hash(page)).toBe(mid)
  expect((await view(page).boundingBox())!.y).toBeCloseTo(y)
  expect(await page.locator('.motion').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
})
test('pointer and touch change real pixels, context loss keeps time', async ({ page, isMobile }) => {
  await open(page, 13)
  const h = await hash(page)
  if (isMobile) await view(page).tap()
  else await view(page).hover()
  await expect.poll(() => hash(page)).not.toBe(h)
  const t = await view(page).getAttribute('data-time')
  const lost = await page
    .locator('.mo-view canvas')
    .first()
    .evaluate((el) => {
      const ext = (el as HTMLCanvasElement).getContext('webgl2')?.getExtension('WEBGL_lose_context')
      if (!ext) return false
      ext.loseContext()
      window.setTimeout(() => ext.restoreContext(), 1800)
      return true
    })
  if (lost) {
    await expect(page.locator('.mo-read')).toContainText('Canvas')
    expect(await hash(page)).not.toBe(0)
    await expect(page.locator('.mo-read')).toContainText('WebGL')
  }
  expect(await view(page).getAttribute('data-time')).toBe(t)
})
test('camera keys, source switching and precision scrubbing', async ({ page, isMobile }) => {
  await open(page, 6)
  const h = await hash(page)
  await button(page, 'Camera').click()
  await button(page, 'Dolly in').click()
  await expect.poll(() => hash(page)).not.toBe(h)
  await expect(page.locator('.mo-fields select[aria-label=Property]')).toHaveValue('Camera Z')
  await button(page, 'Duplicate key').click()
  await expect(page.locator('.mo-fields .mo-actions button')).toHaveCount(3)
  await button(page, 'Delete key').click()
  await expect(page.locator('.mo-fields .mo-actions button')).toHaveCount(2)
  if (isMobile) await button(page, 'Sources').click()
  const before = await hash(page)
  await page.locator('.motion [aria-label="Source A"]:visible').selectOption('heart')
  await expect.poll(() => hash(page)).not.toBe(before)
})
test('each motion effect changes rendered particles at a fixed time', async ({ page, isMobile }) => {
  test.setTimeout(120000)
  await open(page, 6)
  if (isMobile) await button(page, 'Effects').click()
  const select = page.locator('.mo-fields [aria-label="Effect"]')
  const names = await select.locator('option').allTextContents()
  await select.selectOption('Transform')
  await page.waitForTimeout(250)
  const baseline = await hash(page)
  for (const effect of names.filter((name) => name !== 'Transform')) {
    await select.selectOption(effect)
    await expect.poll(() => hash(page), { message: effect }).not.toBe(baseline)
    await select.selectOption('Transform')
    await expect.poll(() => hash(page), { message: 'restore ' + effect }).toBe(baseline)
  }
})
