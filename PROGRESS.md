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
