/* global Image, ImageData, document, engine */
import { Buffer } from 'node:buffer'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { build } from 'esbuild'
import { chromium } from 'playwright'

const illustrations = {
  automotive:
    '<circle cx="330" cy="201" r="138" fill="#ffc08a"/><path d="M53 274l43-32 99-14 73-63h123l66 61 104 24 26 35v28H53Z" fill="#ff641e"/><path d="M218 229l59-52h106l55 52Z" fill="#393143"/><path d="M64 272h501" stroke="#ffc694" stroke-width="6"/><circle cx="163" cy="310" r="45" fill="#22202b" stroke="#ffa267" stroke-width="8"/><circle cx="475" cy="310" r="45" fill="#22202b" stroke="#ffa267" stroke-width="8"/>',
  architecture:
    '<circle cx="410" cy="177" r="136" fill="#ff723a"/><path d="M65 375L220 38l107 47 150 290H65Z" fill="#9faaaa"/><path d="M220 38v337h257L327 85Z" fill="#566467"/><path d="M290 129l112 200H290Z" fill="#18262b"/><path d="M97 338h383M113 294h342M131 251h304M151 208h264M172 163h223M193 118h175" stroke="#d5dfd9" stroke-opacity=".54" stroke-width="5"/>',
  geometry:
    '<path d="M85 253 307 57l248 87-222 197Z" fill="#ff641e"/><path d="M85 253l248 88v103L85 343Z" fill="#834938"/><path d="M333 341l222-197v96L333 444Z" fill="#ffc16c"/><path d="M153 220l226 76m-182-116 227 76m-181-116 228 76m-183-116 228 76" fill="none" stroke="#ffd991" stroke-width="8"/>',
  wordmark:
    '<path d="M57 155h49l23 23v110l-23 23H57zm18 22v112h22l13-13v-86l-13-13z M153 155h56l17 17v122l-17 17h-56l-17-17V172zm5 22v112h46V177z M236 155h81v22h-30v134h-22V177h-29z M330 155h22v156h-22z M369 155h77v22h-55v44h47v22h-47v68h-22z M455 155h25l29 62 31-62h25l-44 89v67h-22v-67z" fill="#f9e7d2" fill-rule="evenodd"/><path d="M56 348h505" stroke="#ff641e" stroke-width="15"/>',
  organic:
    '<path d="M320 425C106 396 49 229 89 170q90-42 190 118-66-141 47-240 96 88 38 235 93-149 190-110 36 100-95 206Z" fill="#8dc9bf"/><path d="M320 423q-29-140 6-362m-12 362Q188 284 92 176m231 247q112-131 221-240" fill="none" stroke="#faf2b7" stroke-width="7"/>',
  color:
    '<circle cx="251" cy="203" r="155" fill="#f2754f"/><circle cx="397" cy="203" r="155" fill="#604ed8"/><circle cx="323" cy="318" r="137" fill="#43abac"/><circle cx="319" cy="223" r="76" fill="#ffce66"/><path d="M30 430 582 38" stroke="#ece1eb" stroke-width="12"/>',
}

const output = await build({
  entryPoints: ['src/engines/image.ts'],
  bundle: true,
  format: 'iife',
  globalName: 'engine',
  write: false,
})
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.addScriptTag({ content: output.outputFiles[0].text })
  await mkdir('public/studies', { recursive: true })
  for (const [name, content] of Object.entries(illustrations)) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480"><rect width="640" height="480" fill="#16131e"/>${content}</svg>`
    await writeFile(`public/studies/${name}.svg`, svg)
  }
  const art = [
    ['portrait', 'portrait.jpg', 'Detailed Portrait'],
    ['astronaut', 'astronaut.png', 'Cinematic Contrast'],
    ...Object.keys(illustrations).map((name, index) => [
      name,
      `studies/${name}.svg`,
      [
        'Fine Color Dots',
        'Edge Illustration',
        'Orange Accent',
        'Soft Halftone',
        'Fine Stippling',
        'Color Particles',
      ][index],
    ]),
  ]
  async function render(file, look, size) {
    const type = file.endsWith('svg') ? 'svg+xml' : file.endsWith('jpg') ? 'jpeg' : 'png'
    const url = `data:image/${type};base64,${(await readFile('public/' + file)).toString('base64')}`
    const encoded = await page.evaluate(
      async ({ url, look, size }) => {
        const input = new Image()
        input.src = url
        await input.decode()
        const canvas = document.createElement('canvas')
        canvas.width = 480
        canvas.height = Math.round((480 * input.height) / input.width)
        const context = canvas.getContext('2d')
        context.drawImage(input, 0, 0, canvas.width, canvas.height)
        const { width, height, data } = engine.convert(
          context.getImageData(0, 0, canvas.width, canvas.height),
          {
            ...engine.defaults,
            ...engine.looks[look],
            mode:
              look === 'Hero Halftone'
                ? 'Classic Halftone'
                : (engine.looks[look]?.mode ?? 'Classic Halftone'),
          },
          true,
        )
        const buffer = document.createElement('canvas')
        buffer.width = width
        buffer.height = height
        buffer.getContext('2d').putImageData(new ImageData(data, width, height), 0, 0)
        const background = engine.looks[look]?.background ?? engine.defaults.background
        canvas.width = size
        canvas.height = Math.round((size * height) / width)
        context.fillStyle = background
        context.fillRect(0, 0, canvas.width, canvas.height)
        context.drawImage(buffer, 0, 0, canvas.width, canvas.height)
        return canvas.toDataURL('image/webp', 0.88).split(',')[1]
      },
      { url, look, size },
    )
    return Buffer.from(encoded, 'base64')
  }
  for (const [name, file, look] of art)
    await writeFile(`public/studies/${name}.webp`, await render(file, look, 640))
  const looks = await page.evaluate(() => Object.keys(engine.looks))
  for (const [index, look] of looks.entries())
    await writeFile(`public/studies/style-${index}.webp`, await render('portrait.jpg', look, 176))
  for (const [name, look] of [
    ['halftone', 'Hero Halftone'],
    ['stippling', 'Fine Stippling'],
    ['rgb', 'Fine Color Dots'],
  ]) {
    await writeFile(`public/studies/hero-${name}.webp`, await render('portrait.jpg', look, 720))
    await writeFile(`public/studies/hero-${name}-small.webp`, await render('portrait.jpg', look, 420))
  }
} finally {
  await browser.close()
}
