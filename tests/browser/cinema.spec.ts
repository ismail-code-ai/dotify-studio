import { test, expect, type Page } from '@playwright/test'

async function seek(page: Page, phase: number) {
  await page.evaluate((value) => {
    const host = document.querySelector<HTMLElement>('.film')!
    const pin = document.querySelector<HTMLElement>('.film-pin')!
    window.scrollTo(0, Math.round(host.offsetTop + ((host.offsetHeight - pin.offsetHeight) * value) / 6))
  }, phase)
  await expect
    .poll(async () => Math.abs(Number(await page.locator('.film').getAttribute('data-phase')) - phase))
    .toBeLessThan(0.01)
}

test('cinema holds and reconstructs identical pixels after reverse scroll and context recovery', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value: function (kind: string, opts: object) {
        return Reflect.apply(original, this, [
          kind,
          kind === 'webgl2' ? { ...opts, preserveDrawingBuffer: true } : opts,
        ])
      },
    })
  })
  await page.goto('/')
  const canvas = page.locator('.film-pin canvas')
  await expect(canvas).toBeVisible()
  const pixels = () =>
    canvas.evaluate((element) => {
      const c = element as HTMLCanvasElement
      const gl = c.getContext('webgl2')!
      const data = new Uint8Array(c.width * c.height * 4)
      gl.readPixels(0, 0, c.width, c.height, gl.RGBA, gl.UNSIGNED_BYTE, data)
      let hash = 0,
        lit = 0
      for (let i = 0; i < data.length; i += 16) {
        hash = (Math.imul(hash, 31) + data[i]!) | 0
        if (data[i]! > 130) lit++
      }
      return { hash, lit }
    })
  await seek(page, 3)
  const glyph = await pixels()
  expect(glyph.lit).toBeGreaterThan(100)
  await page.waitForTimeout(600)
  expect(await pixels()).toEqual(glyph)
  for (const phase of [4.5, 1, 5]) {
    await seek(page, phase)
    expect((await pixels()).hash).not.toBe(glyph.hash)
    await seek(page, 3)
    expect(await pixels()).toEqual(glyph)
  }
  const ext = await canvas.evaluateHandle((el) =>
    (el as HTMLCanvasElement).getContext('webgl2')!.getExtension('WEBGL_lose_context'),
  )
  if (await ext.evaluate((value) => Boolean(value))) {
    await ext.evaluate((value) => value!.loseContext())
    await expect(page.locator('.film-static')).toBeVisible()
    await ext.evaluate((value) => value!.restoreContext())
    await expect(canvas).toBeVisible()
    await expect.poll(pixels).toEqual(glyph)
  }
  await seek(page, 6)
  await expect(page.locator('#work')).toBeInViewport()
})
test('no WebGL keeps the scene text, artwork and native demo link available', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value: function (kind: string, ...args: unknown[]) {
        return kind === 'webgl2' ? null : Reflect.apply(original, this, [kind, ...args])
      },
    })
  })
  await page.goto('/')
  await seek(page, 3)
  await expect(page.locator('.film-static')).toHaveAttribute('src', '/studies/3d/type.webp')
  await expect(page.getByRole('heading', { name: 'Write with dots.' })).toBeVisible()
  await page.locator('.film-skip').click()
  await expect(page.locator('#work')).toBeInViewport()
})

test('visible composition settles to the same image from either direction', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.film-pin canvas')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  async function capture(phase: number) {
    await seek(page, phase)
    await page.waitForTimeout(400)
    return page.screenshot({ scale: 'css' })
  }
  const wordmark = await capture(3)
  const depth = await capture(4)
  expect(depth.equals(wordmark)).toBe(false)
  expect((await capture(3)).equals(wordmark)).toBe(true)
})
