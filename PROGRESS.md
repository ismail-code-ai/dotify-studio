# Phase 01 verification

## Implemented

- Responsive landing page with a pointer-reactive Canvas hero, surface and particles comparison, and linked procedural studies.
- Studio with three reproducible presets, real-time count, size, opacity, mark shape, colors, rotation and seed, plus zoom, fit, expanded preview, and reset.
- Preset gallery and guide, a persistent dark and light theme, and the original dotted DOTIFY wordmark.
- Vite static build, strict TypeScript, ESLint, Vitest, Playwright, local font files, and runtime license notices.

## Checks

| Check | Result |
| --- | --- |
| Clean install from the lockfile | Passed |
| ESLint | Passed |
| TypeScript | Passed |
| Vitest | 5 passed |
| Playwright Chromium desktop | 5 passed |
| Playwright iPhone 13 WebKit emulation | 5 passed |
| Vite production build | Passed |
| npm advisory scan | 0 known advisories in the locked tree at verification time |

Playwright checked live pixel changes, reset, preset navigation, comparison, theme persistence, basic keyboard-accessible control semantics, reduced motion, 320 px width, and absence of third-party network requests on the tested landing-to-Studio flow. The suite checks the artwork stays centered on high-DPI canvases. Reviewed both capture sizes. WebKit ran on Linux with emulated iPhone settings and user-local runtime libraries.

The production entry JavaScript measured 206.06 kB before gzip and 66.22 kB gzipped in Vite's build output. The lazy Studio chunk measured 8.25 kB before gzip and 2.73 kB gzipped. This phase did not benchmark frame rate or input processing.

| Capture | Desktop Chromium | iPhone 13 WebKit |
| --- | --- | --- |
| Landing | [PNG](docs/qa/desktop-chromium-landing.png) | [PNG](docs/qa/iphone-webkit-landing.png) |
| Studio | [PNG](docs/qa/desktop-chromium-studio.png) | [PNG](docs/qa/iphone-webkit-studio.png) |

## Current limits

The editor works with built-in procedural presets in Canvas 2D and caps scene generation at 18,000 points. The comparison uses original procedural artwork. Theme preference is saved locally and editor adjustments are session-only. File inputs, image processing, text, model imports, timelines, project storage, export, and localization are scheduled for later phases. Physical iPhone Safari coverage remains open.

## Phase 02 starting point

After approval, create `feat/phase-02-image-engine` from the finished Phase 01 branch. Use the existing Canvas preview boundary to add validated local image input and deterministic luminance sampling. Verify PNG, JPEG, WebP, and safe SVG handling before wiring image modes and the original-versus-particles comparison.

# Phase 02 verification

Branch `feat/phase-02-image-engine` started from clean Phase 01 commit `ec0cd45`. The approved Phase 02 scope specifies seven modes.

- Import, replace and remove local PNG, JPEG, WebP or restricted SVG via picker or drop. The editor shows file name, dimensions and byte size in KB. Samples include a public-domain NASA portrait and an original vector mountain.
- Classic Halftone, Ordered Dithering, Floyd–Steinberg Dithering, Stippling, Pixel Dots, Edge Particles and RGB Particles run in a cancellable worker.
- Eight image presets apply real settings. Adjust size, density, spacing, brightness, contrast, gamma, threshold, opacity, randomness, foreground, background, source color, transparency, inversion, mark shape and seed.
- Original, Particles and Compare share the same fitted image frame. Zoom, fit, expanded view, reset, processing status and import errors are connected.

## Production checks

ESLint, strict TypeScript and Vite production build passed. Vitest passed 10 tests. Playwright passed 16 tests in 24.1 seconds, eight per browser, including the unchanged Phase 01 suite. Tests cover all four formats, the seven mode outputs, alpha and color, rejected SVG resources, damaged PNG, invalid replacement, reset, removal, comparison alignment and preview controls. The WebKit browser used the existing user-local libraries, with Playwright's system-library preflight disabled.

| Capture | Source | Comparison | Classic Halftone |
| --- | --- | --- | --- |
| Chromium desktop | [PNG](docs/qa/image/desktop-chromium-Original.png) | [PNG](docs/qa/image/desktop-chromium-Compare.png) | [PNG](docs/qa/image/desktop-chromium-Particles.png) |
| iPhone 13 WebKit emulation | [PNG](docs/qa/image/iphone-webkit-Original.png) | [PNG](docs/qa/image/iphone-webkit-Compare.png) | [PNG](docs/qa/image/iphone-webkit-Particles.png) |

One production-suite observation per browser for astronaut.png (512 × 512, 791,555 bytes) measured 222 ms in Chromium and 416 ms in mobile WebKit. The interval starts at the picker change event and ends two animation frames after the converted canvas mounts. It includes decode, worker startup, processing, messaging and rendering. The suite ran with two workers. These timings are environment-specific.

| JavaScript | Phase 01 raw / gzip kB | Phase 02 raw / gzip kB |
| --- | --- | --- |
| Entry | 206.06 / 66.22 | 206.78 / 66.48 |
| Studio | 8.25 / 2.73 | 19.85 / 7.34 |
| Image worker | — | 2.87 / 1.57 |

Studio also loads 2.94 kB CSS (1.12 kB gzip). The local sample assets load in Studio. No new project dependencies were required.

## Limits

The input cap is 20 MiB, 12,000 pixels per side and 32 megapixels. Plain SVG is limited to 1 MiB and 5,000 elements. Styles, scripts, references, embedded images, text and gradients are excluded. The editor processes a single raster frame. Source and converted views use bounded preview buffers as described in ARCHITECTURE.md. Image settings are session-only. Physical iPhone Safari testing and user visual acceptance remain pending. Phase 03 and exports are outside this release.

# Phase 02.5 corrective milestone

Baseline `f31f9f5` matched the latest production deployment and remote main. The phase branches had no Phase 03 branch. The screenshots showed the same procedural subject repeated through the landing, an inspector that grew the page around the canvas, undersized controls, and RGB marks darkened by small radii and multiplicative luminance/channel opacity.

- Landing now has a reversible six-stage portrait, an interactive conversion lab with in-memory Studio handoff, eight particle studies, and the Import, Customize, Create workflow.
- The mobile workspace fits inside the viewport with safe-area navigation and three sheet positions. The desktop inspector is resizable. Both share the aspect-correct canvas, comparison, fullscreen and grouped adjustments. Image zoom supports pinch, pan and double-tap fit.
- Image editing adds visual preset previews, 14 presets, deterministic Auto Enhance with comparison, three sizing behaviors, non-destructive preparation and bounded history with keyboard shortcuts.
- RGB uses one source-colored mark per cell with a smooth contrast curve. Draft, Auto and Fine set preview resolution limits. The existing seven modes, file validation and SVG constraints remain covered by tests.

## RGB measurements

On the 512 × 512 NASA fixture, Classic Halftone is available alongside the revised RGB mode. The dedicated matched RGB benchmark uses the screenshot's contrast 106, gamma 2.15, size 93 and spacing 6. It tests seven warm samples per build and reports the median conversion function time. Mean luma is calculated from composited output pixels on the same dark background, on a 0–255 scale.

| Browser | Baseline median | Updated median | Baseline mean luma | Updated mean luma |
| --- | ---: | ---: | ---: | ---: |
| Chromium desktop | 42.1 ms | 77.2 ms | 21.5 | 107.4 |
| iPhone 13 settings in Linux WebKit | 39 ms | 60 ms | 21.9 | 108.5 |

The timing isolates conversion and excludes file decode, worker startup and display. The image visible in the physical iPhone screenshots was unavailable as a source file. The matched fixture reproduced the visibility issue using the same controls. The resulting images are in [Chromium RGB comparison](docs/qa/phase-02-5/rgb-chromium.png) and [WebKit RGB comparison](docs/qa/phase-02-5/rgb-webkit-emulated.png).

## Limits

Image history is bounded to the active source and stays in memory. The crop uses aspect and position controls. The erase brush applies at the end of a stroke and has a bounded list of mask points. Full coverage on actual iPhone hardware, Safari browser chrome and assistive technology remains pending.

## Release verification

ESLint, strict TypeScript, 13 unit tests and the Vite production build passed. Playwright passed 23 browser tests across Chromium and iPhone 13 WebKit emulation. The Chromium CDP multi-touch test is intentionally skipped in WebKit because that runner lacks the input protocol required by the test. The matrix checks horizontal bounds, canvas aspect and navigation reachability in both orientations from 320 to 1920 CSS pixels. See the [before-and-after capture index](docs/qa/phase-02-5/README.md).

The matching one-worker browser suite recorded end-to-end PNG import at 194 → 305 ms in desktop Chromium and 468 → 338 ms in emulated WebKit. These are individual observations including decode, worker startup and rendering. Gzipped production entry JavaScript increased from 66.48 to 74.83 kB. The lazy Studio chunk decreased from 7.34 to 4.52 kB as shared controls moved into the entry. On-demand image processing and the static preview assets use no additional project dependencies.

# Phase 03 typography, logos and shapes

The branch `feat/phase-03-typography-shapes` starts at `bdf9f0b`, which matched local main, remote main and the ready production deployment. The Phase 03 branch did not exist on GitHub at the start of the work.

Studio adds Text, Shapes and Logos alongside Images and Procedural sources. Controls cover multiline font composition and placement, direction-aware Arabic and Latin rendering, shape geometry and patterns, and alpha-fitted logo treatments for SVG and PNG. Editing uses shared undo and redo, the visual preset browser, the original and particle comparison, safe-area sheets and canvas gestures. The landing page adds five direct links into editable type and geometry while retaining its portrait sequence and image lab.

The catalog contains 28 two-dimensional shape and pattern sources and 16 editable creative presets. Thumbnail output is generated by the same rasterizer and conversion engine. Ten locally hosted font families cover English, French and Arabic text. All added font licenses accompany the static build.

## Limits

Text is bounded to 360 Unicode code points and eight lines. Letter spacing uses browser Canvas support and is suppressed on Arabic lines so native joining is preserved. Generated previews and editable particle records stay in the active session. The logo SVG importer still limits artwork to allowlisted shapes and paths with solid paints. Physical iPhone Safari, touch behavior with the browser chrome visible, and VoiceOver remain to be verified on hardware.

## Matched processing benchmark

`scripts/benchmark-phase03.mjs` alternates Phase 02.5 and Phase 03 photo conversions in each browser on the same 512 × 512 NASA PNG. It reports the median of nine warmed measurements per implementation. The generated-source rows measure actual preset rasterization plus conversion with packed marks, also as warmed medians. Timings exclude the editor's debounce, worker startup, transport and canvas paint.

| Operation | Desktop Chromium | iPhone 13 profile on Linux WebKit |
| --- | ---: | ---: |
| Phase 02.5 photograph | 52.3 ms | 31 ms |
| Phase 03 photograph | 67.4 ms | 33 ms |
| Arabic Particle Art raster + marks | 26 ms | 14 ms |
| Geometric Halftone raster + marks | 21.2 ms | 26 ms |

These are timings from this environment. The warm photograph path was slower in this run. The desktop and mobile profiles use different bounded preview sizes, so timings across columns are not a device speed comparison.

| JavaScript bundle, gzip kB | Phase 02.5 | Phase 03 |
| --- | ---: | ---: |
| Application entry | 74.83 | 77.71 |
| Lazy Studio | 4.52 | 7.40 |
| Worker | 2.35 | 2.58 |
| Generated rasterizer and font loader | — | 3.06 combined |

The seven additional font families are local static files loaded on selection. They do not add JavaScript dependencies.

## Release checks and visual verification

ESLint, strict TypeScript, 16 unit tests and the production build passed. Playwright passed 30 tests across desktop Chromium and Linux WebKit with iPhone 13 emulation. Exhaustive iteration of all 28 catalog sources and 16 preset routes ran in Chromium, with representative shape, text and logo coverage in WebKit. The native multi-touch injection test uses Chromium CDP. Those two cases are intentionally skipped by the WebKit project. The accepted Phase 02.5 viewport matrix and image workflows passed.

See [desktop and mobile browser captures](docs/qa/phase-03/README.md) for English, French and Arabic composition, logos, shape controls, preset rendering and both themes.
