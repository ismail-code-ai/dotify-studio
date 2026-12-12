/* global performance, console, process */
import { chromium, devices, webkit } from 'playwright'

const base = process.env.DOTIFY_3D_URL ?? 'http://127.0.0.1:4174'
const median = (series) => [...series].sort((a, b) => a - b)[Math.floor(series.length / 2)]
const projects = [
  [chromium, false],
  [webkit, true],
]
for (const [type, mobile] of projects.filter(
  ([browser]) => !process.env.DOTIFY_BENCH_BROWSER || browser.name() === process.env.DOTIFY_BENCH_BROWSER,
)) {
  const browser = await type.launch(
    mobile ? {} : { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  )
  try {
    const page = await browser.newPage(
      mobile ? devices['iPhone 13'] : { viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 },
    )
    await page.goto(base + '/studio?space=3d&preset3d=knot')
    await page.locator('.three-viewport[aria-busy=false]').waitFor()
    const nav = page.getByRole('navigation', { name: '3D Studio tools' })
    if (mobile) await nav.getByRole('button', { name: 'Adjustments' }).click()
    await page.getByText('Quality', { exact: true }).click()
    const gl = (await page.locator('.three-environment').innerText()) === 'WebGL 2'
    if (gl && !mobile)
      await page.getByRole('combobox', { name: 'Quality profile' }).selectOption('Desktop Ultra')
    else if (mobile)
      await page.getByRole('combobox', { name: 'Quality profile' }).selectOption('Mobile Balanced')
    const marks = page.getByRole('spinbutton', { name: 'Exact particle count' })
    const stats = async () =>
      Object.fromEntries(
        (await page.getByTestId('3d-metrics').innerText())
          .split('\n')
          .reduce(
            (items, item, index, array) => (index % 2 === 0 ? [...items, [item, array[index + 1]]] : items),
            [],
          ),
      )
    const groups = []
    for (const count of gl
      ? mobile
        ? [10000, 25000, 50000]
        : [10000, 25000, 50000, 100000, 250000, 500000]
      : [10000, 25000]) {
      const generation = [],
        fps = [],
        frame = [],
        heap = []
      for (let run = 0; run < 3; run++) {
        const requested = count === (gl ? 500000 : 25000) ? count - run : count + run
        await marks.fill(String(requested))
        await page
          .locator('.three-readout')
          .filter({ hasText: new RegExp('^' + requested.toLocaleString('en-US') + ' particles$') })
          .waitFor({ timeout: 15000 })
        await page.locator('.three-viewport[aria-busy=false]').waitFor()
        const a = await stats()
        generation.push(parseFloat(a.Generation))
        if (mobile) await nav.getByRole('button', { name: 'Canvas' }).click()
        const box = await page.locator('.three-surface').boundingBox()
        const x = box.x + box.width * 0.5,
          y = box.y + box.height * 0.42
        await page.mouse.move(x, y)
        await page.mouse.down()
        for (let t = 0; t < 12; t++) {
          await page.mouse.move(x + Math.sin(t * 0.48) * 44, y + Math.cos(t * 0.38) * 38, { steps: 3 })
          await page.waitForTimeout(14)
        }
        await page.mouse.up()
        await page.waitForTimeout(210)
        if (mobile) await nav.getByRole('button', { name: 'Adjustments' }).click()
        const b = await stats()
        fps.push(Number(b['Interaction FPS']) || 0)
        frame.push(parseFloat(b['Frame CPU']))
        heap.push(await page.evaluate(() => performance.memory?.usedJSHeapSize ?? null))
      }
      groups.push({
        count,
        generationMs: median(generation),
        interactionFPS: median(fps),
        frameCPUms: median(frame),
        approxHeapMiB: heap[0] === null ? null : Math.round(median(heap) / 1048576),
        ...(await stats()),
      })
    }
    if (mobile) await nav.getByRole('button', { name: 'Sources' }).click()
    const imports = []
    for (let run = 0; run < 3; run++) {
      await page.getByRole('button', { name: 'Gallery arch' }).click()
      await page.locator('.three-viewport[aria-busy=false]').waitFor()
      await page.locator('.three-surface[aria-label^="arch.glb,"]').waitFor()
      if (mobile) await nav.getByRole('button', { name: 'Adjustments' }).click()
      imports.push(parseFloat((await stats()).Import))
      if (mobile) await nav.getByRole('button', { name: 'Sources' }).click()
    }
    const switchMetrics = []
    if (mobile) await nav.getByRole('button', { name: 'Canvas' }).click()
    for (let round = 0; round < 4; round++) {
      await page.getByRole('button', { name: '2D Studio', exact: true }).click()
      if (mobile) {
        const sources = page
          .getByRole('navigation', { name: 'Studio tools' })
          .getByRole('button', { name: 'Sources' })
        if ((await sources.getAttribute('aria-pressed')) !== 'true') await sources.click()
      }
      await page.getByRole('button', { name: '3D', exact: true }).click()
      await page.locator('.three-viewport[aria-busy=false]').waitFor()
      if (mobile) {
        const adjustments = nav.getByRole('button', { name: 'Adjustments' })
        if ((await adjustments.getAttribute('aria-pressed')) !== 'true') await adjustments.click()
      }
      switchMetrics.push((await stats())['GPU geometries / textures'])
    }
    console.log(
      JSON.stringify({
        browser: type.name(),
        version: browser.version(),
        mobile,
        viewport: page.viewportSize(),
        groups,
        archImportMs: median(imports),
        switchMetrics,
      }),
    )
  } finally {
    await browser.close()
  }
}
