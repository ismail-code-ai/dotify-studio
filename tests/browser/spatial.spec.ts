import { expect, test, type Page, type TestInfo } from '@playwright/test'
import { readFileSync } from 'node:fs'

const shots = process.env.SPATIAL_SHOTS
const capture = (page: Page, info: TestInfo, name: string) =>
  shots &&
  page.screenshot({ path: `${shots}/${info.project.name}-${name}.png`, animations: 'disabled', scale: 'css' })
const surface = (page: Page) => page.locator('.three-surface')
const stage = (page: Page) => page.locator('.three-viewport')
const mode = (page: Page, name: string) =>
  page.getByRole('group', { name: '3D viewport modes' }).getByRole('button', { name, exact: true })
const mobileTab = async (page: Page, name: string) => {
  const tab = page
    .getByRole('navigation', { name: '3D Studio tools' })
    .getByRole('button', { name, exact: true })
  if ((await tab.isVisible()) && (await tab.getAttribute('aria-pressed')) !== 'true') await tab.click()
}
async function ready(page: Page) {
  await expect(page.locator('.three-readout')).toHaveText(/^[\d,]+ particles$/, { timeout: 15000 })
  await expect(stage(page)).toHaveAttribute('aria-busy', 'false')
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  )
}
async function pixels(page: Page) {
  return await surface(page)
    .locator('canvas:visible')
    .evaluate((element) => {
      const canvas = element as HTMLCanvasElement
      const gl = canvas.getContext('webgl2')
      const w = canvas.width,
        h = canvas.height
      const buf = gl ? new Uint8Array(w * h * 4) : canvas.getContext('2d')!.getImageData(0, 0, w, h).data
      if (gl) gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf)
      let ink = 0,
        hash = 0
      for (let i = 0; i < buf.length; i += 20) {
        const r = buf[i]!,
          g = buf[i + 1]!,
          b = buf[i + 2]!
        if (Math.max(r, g, b) > 62) ink++
        hash = (Math.imul(hash, 31) + r * 5 + g * 3 + b) | 0
      }
      return { ink, hash, gl: !!gl }
    })
}
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value: function (this: HTMLCanvasElement, type: string, options: object) {
        if (type === 'webgl2' && document.documentElement.dataset.noGl === 'true') return null
        return Reflect.apply(original, this, [
          type,
          type === 'webgl2' ? { ...options, preserveDrawingBuffer: true } : options,
        ])
      },
    })
  })
})

test('draws real 3D particles, changes camera, color, count and history', async ({ page }, info) => {
  await page.goto('/studio?space=3d&preset3d=chrome')
  await ready(page)
  const original = await pixels(page)
  if (info.project.name === 'desktop-chromium') expect(original.gl).toBe(true)
  expect(original.ink).toBeGreaterThan(80)
  await capture(page, info, 'sphere')
  await mobileTab(page, 'Adjustments')
  const inspector = page.getByRole('complementary', { name: '3D Adjustments' })
  const shape = inspector.getByRole('combobox', { name: '3D geometry' })
  await shape.selectOption('knot')
  await expect(surface(page)).toHaveAccessibleName(/Torus knot/)
  await ready(page)
  await mobileTab(page, 'Canvas')
  await capture(page, info, 'knot')
  await mobileTab(page, 'Adjustments')
  await inspector.getByRole('spinbutton', { name: 'Exact particle count' }).fill('10000')
  await expect(page.locator('.three-readout')).toHaveText('10,000 particles')
  await ready(page)
  await inspector.getByText('Colors', { exact: true }).click()
  await inspector.getByRole('combobox', { name: 'Color mode' }).selectOption('Single color')
  await inspector.getByRole('combobox', { name: 'Camera projection' }).selectOption('Orthographic')
  await inspector.getByRole('button', { name: 'Front', exact: true }).click()
  await mobileTab(page, 'Canvas')
  await expect.poll(async () => (await pixels(page)).hash).not.toBe(original.hash)
  await page.getByRole('button', { name: 'Undo 3D edit' }).click()
  await mobileTab(page, 'Adjustments')
  await expect(inspector.getByRole('combobox', { name: 'Camera projection' })).toHaveValue('Perspective')
  await page.getByRole('button', { name: 'Redo 3D edit' }).click()
  await expect(inspector.getByRole('combobox', { name: 'Camera projection' })).toHaveValue('Orthographic')
  await mobileTab(page, 'Canvas')
  await mode(page, 'Compare').click()
  await capture(page, info, 'compare')
  const expand = page.getByRole('button', { name: 'Expand 3D preview' })
  await expand.click()
  await expect(page.getByRole('dialog', { name: '3D particle preview' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(expand).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('loads bundled mesh and point cloud, blocks external glTF and keeps usable state', async ({
  page,
}, info) => {
  await page.goto('/studio?space=3d&sample3d=arch')
  await expect(surface(page)).toHaveAccessibleName(/arch.glb/, { timeout: 15000 })
  await ready(page)
  expect((await pixels(page)).ink).toBeGreaterThan(80)
  await capture(page, info, 'imported-glb')
  await mode(page, 'Compare').click()
  await capture(page, info, 'imported-compare')
  await mobileTab(page, 'Sources')
  await page.getByRole('button', { name: 'Geometric bust' }).click()
  await expect(surface(page)).toHaveAccessibleName(/bust.ply/)
  await ready(page)
  await capture(page, info, 'point-cloud')
  const gltf = JSON.parse(readFileSync('public/models/arch.gltf', 'utf8'))
  gltf.buffers[0].uri = 'https://example.invalid/external.bin'
  let requests = 0
  page.on('request', (r) => {
    if (r.url().includes('example.invalid')) requests++
  })
  await page.locator('input[aria-label="Local 3D model"]').setInputFiles({
    name: 'remote.gltf',
    mimeType: 'model/gltf+json',
    buffer: Buffer.from(JSON.stringify(gltf)),
  })
  await expect(page.getByRole('alert')).toContainText(/embedded|external/i)
  await expect(surface(page)).toHaveAccessibleName(/bust.ply/)
  expect(requests).toBe(0)
})

test('preserves 2D and hands off its pixels as labeled 2.5D relief', async ({ page }, info) => {
  const requests: string[] = []
  page.on('request', (r) => requests.push(r.url()))
  await page.goto('/studio')
  await expect(page.getByRole('img', { name: 'Orbital bloom particle preview' })).toBeVisible()
  expect(requests.some((url) => /ThreeStudio|worker-/.test(url))).toBe(false)
  const nav = page
    .getByRole('navigation', { name: 'Studio tools' })
    .getByRole('button', { name: 'Sources', exact: true })
  if (info.project.name === 'iphone-webkit') {
    await expect(nav).toBeVisible()
    await expect(nav).toHaveAttribute('aria-pressed', 'false')
    await nav.click()
    await expect(nav).toHaveAttribute('aria-pressed', 'true')
  }
  await page.getByRole('button', { name: 'Text', exact: true }).click()
  const text = page.getByRole('textbox', { name: 'Custom text' })
  await text.fill('DOTIFY STUDIO')
  await expect(page.getByRole('region', { name: 'Particle preview' })).toHaveAttribute('aria-busy', 'false')
  if (info.project.name === 'iphone-webkit') await nav.click()
  await page.getByRole('button', { name: 'Make 2.5D from source' }).click()
  await expect(surface(page)).toHaveAccessibleName(/2.5D Image relief/, { timeout: 15000 })
  await ready(page)
  await capture(page, info, 'text-handoff')
  await page.getByRole('button', { name: '2D Studio', exact: true }).click()
  if (info.project.name === 'iphone-webkit') {
    await page.getByRole('navigation', { name: 'Studio tools' }).getByRole('button', { name: 'Adjustments' }).click()
  }
  await expect(text).toHaveValue('DOTIFY STUDIO')
})

test('recovers from real WebGL context loss or renders an explicit Canvas fallback', async ({
  page,
}, info) => {
  await page.goto('/studio?space=3d&preset3d=heart')
  await ready(page)
  await capture(page, info, 'heart')
  const lost = await surface(page)
    .locator('canvas:visible')
    .evaluate((el) => {
      const gl = (el as HTMLCanvasElement).getContext('webgl2')
      const ext = gl?.getExtension('WEBGL_lose_context')
      if (!ext) return false
      ext.loseContext()
      window.setTimeout(() => ext.restoreContext(), 1200)
      return true
    })
  if (lost) {
    await expect(page.locator('.three-environment')).toContainText('context lost')
    await expect.poll(async () => (await pixels(page)).ink).toBeGreaterThan(60)
    await expect(page.locator('.three-environment')).toHaveText('WebGL 2', { timeout: 10000 })
    await expect.poll(async () => (await pixels(page)).gl).toBe(true)
  }
  await page.addInitScript(() =>
    document.addEventListener('DOMContentLoaded', () => {
      document.documentElement.dataset.noGl = 'true'
    }),
  )
  await page.goto('/studio?space=3d&preset3d=galaxy')
  await ready(page)
  await expect(page.locator('.three-environment')).toContainText('Canvas fallback')
  await expect.poll(async () => (await pixels(page)).ink).toBeGreaterThan(80)
  await capture(page, info, 'fallback')
})

test('renders editable visuals for geometry, Arabic and photographic relief presets', async ({
  page,
}, info) => {
  for (const id of ['galaxy', 'type', 'arabic', 'portrait']) {
    await page.goto('/studio?space=3d&preset3d=' + id)
    if (['type', 'arabic', 'portrait'].includes(id))
      await expect(surface(page)).toHaveAccessibleName(/2.5D/, { timeout: 15000 })
    await ready(page)
    expect((await pixels(page)).ink, id).toBeGreaterThan(65)
    await capture(page, info, id)
  }
  await mobileTab(page, 'Styles')
  const presets = page.locator('.three-presets:visible')
  await expect(presets.getByRole('button', { name: 'Orange Torus' })).toBeVisible()
  await capture(page, info, 'presets')
  await presets.getByRole('button', { name: 'Orange Torus' }).click()
  await expect(surface(page)).toHaveAccessibleName(/Torus/)
  await ready(page)
  await page.getByRole('button', { name: /switch to light theme/i }).click()
  await capture(page, info, 'light')
})

test('keeps the spatial canvas and its mobile sheets usable in both orientations', async ({ page }, info) => {
  await page.goto('/studio?space=3d&preset3d=galaxy')
  await ready(page)
  for (const [width, height] of [
    [320, 650],
    [390, 844],
    [768, 1024],
    [844, 390],
    [1024, 768],
    [1440, 1000],
  ]) {
    await page.setViewportSize({ width: width!, height: height! })
    const bounds = await surface(page).boundingBox()
    expect(bounds?.width).toBeGreaterThan(150)
    expect(bounds?.height).toBeGreaterThan(100)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await mobileTab(page, 'Adjustments')
    await expect(page.getByRole('combobox', { name: '3D geometry' })).toBeVisible()
    // Studio has one movable viewport. The inspector cannot make it disappear.
    await expect(surface(page)).toBeVisible()
    await mobileTab(page, 'Canvas')
  }
  if (info.project.name === 'desktop-chromium') {
    await page.setViewportSize({ width: 390, height: 844 })
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 })
    const bounds = (await surface(page).boundingBox())!
    const x = bounds.x + bounds.width / 2,
      y = bounds.y + bounds.height / 2
    const original = await pixels(page)
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [
        { x: x - 25, y, id: 0 },
        { x: x + 25, y, id: 1 },
      ],
    })
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [
        { x: x - 52, y: y - 8, id: 0 },
        { x: x + 66, y: y - 8, id: 1 },
      ],
    })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect.poll(async () => (await pixels(page)).hash).not.toBe(original.hash)
    await page.getByRole('button', { name: 'Fit 3D object' }).click()
    await expect.poll(async () => (await pixels(page)).ink).toBeGreaterThan(70)
  }
})
