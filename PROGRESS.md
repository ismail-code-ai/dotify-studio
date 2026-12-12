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

# Phase 04 spatial particle workspace

The feature branch `feat/phase-04-3d-particle-engine` starts from Phase 03 production commit `1d5e0b5`. Studio adds 24 procedural sources, five validated static model formats, nine sampling choices, six point marks, eight color modes, 21 editable presets, four original CC0 samples, and a 2.5D handoff for 2D source data. The landing showcase uses local, pre-rendered thumbnails. The application loads Three.js and its processing worker after the user opens the 3D workspace.

## Supported source and render limits

Volume sampling verifies one closed, consistently wound convex mesh under a bounded topology check. Open, concave or over-budget meshes fall back to area-weighted surface sampling. Embedded textures, material libraries, unsupported glTF features and external dependencies are outside the importer’s static subset. Original model colors preserve supported vertex and material RGB values. The Canvas fallback approximates point shapes and depth fade, samples a subset of the points and draws source meshes as wireframes. It shares settings with WebGL and keeps them during recovery.

The original image, text, shape and logo tools remain available in the 2D workspace. Phase 04 adds relief and extrusion from flat pixels. Editing history is local to the current 3D session. Replacing the imported asset starts a new model history. Physical iPhone Safari, GPU memory pressure guidance and VoiceOver verification require device testing.

## Bundle and 2D investigation

Phase 03 added an optional mark buffer and logo-specific branches to the image loop. Photo processing does not allocate the mark buffer. Phase 04 preserves the existing 2D conversion and preview logic, and browser request checks verify that plain 2D Studio opens without loading the spatial renderer or worker.

The pre-change comparison between Phase 02.5 and Phase 03 measured 70.7 and 61.8 ms in Chromium and 40 and 34 ms in WebKit. These figures differ from the earlier Phase 03 report. The matched follow-up interleaved the accepted Phase 03 code and the current build over nine warmed repetitions of the same 512 × 512 photograph. The medians were 53.8 → 54.2 ms in Chromium and 21 → 31 ms in WebKit. This timer excludes browser decode, worker startup, and viewport paint. The unchanged source and variability between bundles limit attribution of the earlier slowdown.

| Compressed JavaScript | Phase 03 | Phase 04 |
| --- | ---: | ---: |
| App entry | 77.71 kB | 78.25 kB |
| Lazy 2D Studio | 7.40 kB | 7.92 kB |
| 2D image worker | 2.58 kB | 2.60 kB |
| Lazy 3D Studio with renderer | — | 143.25 kB |
| Lazy 3D sampler worker | — | 67.81 kB |

Model-specific loaders are fetched on demand after format validation. Vite warns that the isolated WebGL chunk is larger than 500 kB uncompressed.

## Rendering benchmark

The benchmark uses a torus knot, perspective camera, grid enabled, three runs per count and browser, and browser-generated orbit input. Generation times exclude the 90 ms edit debounce, worker startup and transfer. Frame CPU time measures preparation and submission on the main thread. Interaction FPS measures requestAnimationFrame intervals and includes renderer contention. JavaScript heap readings are approximate and exclude GPU and worker memory.

Linux x86-64 cloud host, five logical CPUs, AMD EPYC 9V74. Chromium 145.0.7632.6 uses ANGLE SwiftShader software WebGL at 1440 × 1000 and DPR 1.0. The following are software renderer results, with Ultra selected to measure the largest budgets.

| Particles | Median generation | Median orbit FPS | Median frame CPU |
| ---: | ---: | ---: | ---: |
| 10,000 | 12.2 ms | 60 | 0.3 ms |
| 25,000 | 17.1 ms | 60 | 0.2 ms |
| 50,000 | 32.0 ms | 43 | 0.1 ms |
| 100,000 | 34.2 ms | 26 | 0.2 ms |
| 250,000 | 89.8 ms | 14 | 0.2 ms |
| 500,000 | 182.5 ms | 8 | 0.2 ms |

The bundled GLB imported in 18.7 ms median. The single view recorded two draw calls with grid enabled. Four round trips between 2D and 3D retained two actively rendered geometries and zero textures. Reported main-page heap was approximately 16 MiB across these samples. Auto uses a lower cap when sustained measured interaction rates fall below 26 FPS.

See the [Phase 04 browser capture index](docs/qa/phase-04/README.md) for the actual artwork, model comparison, mobile layout, themes and fallback.

Linux Playwright WebKit 26.0 used a 390 × 664 iPhone 13 profile and rendered at DPR 1.35. The emulated browser reported “Apple GPU.” These timings have no hardware iPhone provenance. WebKit did not expose a page heap counter.

| Particles | Median generation | Median orbit FPS | Median frame CPU |
| ---: | ---: | ---: | ---: |
| 10,000 | 23–62 ms | 43–61 | 1 ms |
| 25,000 | 33–35 ms | 52–62 | 2–3 ms |
| 50,000 | 51–57 ms | 41–46 | 4 ms |

WebKit values show the range between two three-run medians. GLB import medians were 34 and 74 ms. The measured single view had two draw calls, two geometries and zero textures. The second run reported two geometries and zero textures after each of four source round trips.

## Verification

ESLint, strict TypeScript, 27 unit tests and the production build passed. Playwright passed 42 tests across desktop Chromium and iPhone 13 emulation in Linux WebKit. Two existing tests run in Chromium only for exhaustive 2D catalog coverage and CDP touch injection. The spatial tests read rendered pixel data, test Canvas fallback and WebGL context recovery, check local GLB and PLY loading, verify external glTF requests are blocked, and exercise touch gestures, viewport controls, and 2D handoff.

# Phase 05 motion workspace

Branch `feat/phase-05-motion-system` started at accepted main `42ff54e`. The implementation adds a lazy Motion dialog, worker matching for two planar or spatial inputs, 44 effects, 30 editable recipes, ten live pointer modes, camera paths, keyframes, a multitrack editor and isolated scroll scrubbing. The two source editors stay mounted. The landing studies use local renders with static alternatives for reduced motion. The package manifest and lockfile are unchanged.

## Performance

The Phase 04 and Phase 05 production entry bundles measured 239.35 → 240.16 kB raw and 78.25 → 78.43 kB gzipped. The lazy Motion JS measures 35.23 kB raw and 13.86 kB gzipped. Its stylesheet adds 1.69 kB gzipped. The on-demand shared Three.js chunk measures 125.88 kB gzipped. The separate source worker measures 137.28 kB raw.

Matched image conversion used `DOTIFY_IMAGE_BASELINE=42ff54e node scripts/benchmark-phase03.mjs`. Nine warm runs of the 512 px fixture measured 168.1 → 169.1 ms in Chromium and 30 → 40 ms in Linux WebKit. The image engine source is identical across these builds. Host load varied appreciably between runs.

The Phase 04 orbit script used three runs per count at 1440 × 1000 on Chromium SwiftShader. The first run preceded Motion implementation. The follow-up overlapped a motion benchmark at the lower counts, so these observations include contention. Draw calls stayed at two with grid and geometry/texture counts at 2/0 across the four editor switches. The GLB median was 30.6 → 28.7 ms.

| Points | Generation before / after ms | Orbit before / after FPS |
|---:|---:|---:|
| 10,000 | 18.7 / 41.9 | 56 / 26 |
| 25,000 | 36.9 / 68.5 | 42 / 18 |
| 50,000 | 70.1 / 70.5 | 21 / 15 |
| 100,000 | 81.6 / 106.8 | 18 / 11 |
| 250,000 | 170.1 / 161.1 | 8 / 8 |
| 500,000 | 356.7 / 310.1 | 5 / 4 |

[Motion measurements, screenshots and recording](docs/qa/phase-05/README.md) include direct seeks through 500,000 points. At 25,000 points the morph averaged 55.5 FPS. At 50,000 it averaged 35 FPS and adapted to 35,000 points. At 500,000, scroll seeks took 469 ms median under contention. Use a lower count for interactive work. A physical iPhone Safari, hardware GPU, memory pressure and VoiceOver review remain outstanding.

## Verification notes

ESLint, strict TypeScript, the production build and 121 Vitest cases passed. Linux WebKit required workspace-local Debian libraries linked into its WPE bundle. The launcher bypassed the system cache preflight after verification of the libraries. Scroll timestamp assertions use six decimal places and the context-loss check retains the extension handle until restoration. The original browser cases include two Chromium-only checks.

The final production-build browser run passed 52 cases in 3.3 minutes with two expected WebKit skips. Both projects verified pixel changes across the effect library, reverse scrolling, pointer or touch, playback, camera keys, source switching and context recovery. A separate Chromium smoke test opened the landing morph and paired a procedural Studio capture with a spatial capture in the same session. No new runtime dependencies were added. Runtime packages use MIT, ISC or OFL-1.1.

## Phase 06 · Advanced export and developer integrations

Based on accepted main d8d9888 from PR #4. Implemented the shared export dialog, local media and point writers, portable schema v1, generated website packages and a landing section with real PNG, GIF and GLB downloads. The [evidence directory](docs/qa/phase-06/README.md) includes screenshots, examples of every implemented format, independent validation instructions, measurements and a manual device checklist.

The 4,000-point comparison at 2.16 s matched the visible bounds of the Studio render within one pixel. Hardware effects can differ. Chromium generated VP8 WebM and AVC MP4 at 24 FPS. Both decoded with 24 frames and 1.000 s duration. Linux WebKit with an iPhone profile advertised neither encoder. A PNG ZIP remains available. All five package ZIPs installed, built and rendered independently. The offline page ran from disk. GSAP held and reversed the same measured pixels.

The initial JS entry grew from 78.43 to 78.74 kB gzip. Media, data and developer workers load on demand. Single-run 1080p PNG timings ranged from 219 to 1947 ms for 10k–500k sources. The 10k 4K sample took 333 ms. Large vector and text jobs can still stall the UI. Physical iPhone Safari testing is pending.

**Open design issue.** The owner is dissatisfied with the mobile Motion Studio interface. Revisit it during final redesign and QA. Phase 06 preserves the current Motion layout. No Phase 07 work has started.

### Verification

ESLint, strict TypeScript, 137 Vitest cases and the production build passed. The browser suite has 62 cases across both projects. Two are Chromium-only and skip on WebKit. The two optional screenshot captures passed with DOTIFY_SCREENSHOTS enabled. Parallel runs experienced five-second Chromium image-preview timeouts, initially in three image workflows and subsequently in the gallery. The last broad run had 57 passes, four skips including the optional captures, and one gallery timeout. A single-worker follow-up covered the gallery, all export tests and the spatial presets on both browsers. The follow-up passed all 12 cases without widening any assertion timeout. All 60 applicable cases therefore passed across runs. The intermittent preview timing under CPU contention remains a QA risk.

## Phase 07 · Visual review candidate

- Branch `feat/phase-07-visual-redesign` started from the verified Phase 06 merge `2c9deec` (PR #5). No existing Phase 07 branch or PR was found. Vercel reported success for the accepted commit. The cloud browser could not access production or the Prestige UI reference through the proxy. Local production builds and the supplied brief were used. No external template or new dependency was added.
- Reworked the homepage, navigation, light and dark palettes, particle brand, reversible portrait study, conversion lab, sculpture browser, motion sequence, web examples and final CTA. Added 24 procedural forms, 12 fields, 85 gallery entries, filtering and local favorites. Added searchable learning content and in-place English, French and Arabic UI switching with RTL and LTR technical content.
- Added source collapse, resizable inspectors, section shortcuts, numeric controls and local save. Motion levels share live state and history. Compact screens use a full-width canvas, transport strip, contextual sheets and a foldable timeline. The previous owner rejection remains open until explicit visual review.
- Projects supports local thumbnails, sorting, search, duplication, rename, confirmed deletion, download, validated import and reopening. Static portable samples have limited editability. The export presentation preserves local adapters, video capability checks and the sandboxed developer preview.
- QA includes actual browser screenshots, six recordings, independent artifact checks and isolated builds of the five supplied website packages. See [Phase 07 QA](docs/qa/phase-07/README.md). The 2D timeout investigation and WebKit paused-frame issue are documented there. No timeouts were increased.
- No physical iPhone was available. Check Safari, storage, touch, safe areas, downloads, accessibility and translated diagnostics on devices. Browser preferences, cached projects and favorites do not transfer across preview domains. The owner's approval gates any merge. Phase 08 has not started.
- Final regression run passed 68 browser checks without retries, with two existing Chromium-only checks skipped by WebKit. All eight focused product checks passed on the final build. ESLint, strict TypeScript, all 140 unit tests, Vite build, the Phase 06 decoder script and isolated package builds passed. The localization check covered all three languages on both browser engines.
- The matched 1440 × 900 software benchmark recorded 79,037 versus 84,884 initial JS bytes, 196 ms median first paint in each build, 27.6 hero draws per second on the candidate and a 33.3 to 48.7 ms change in the two-frame scroll probe. The candidate also took longer for zoom, dialog opening and PNG readiness. See the raw results in the QA directory.

## Phase 07.1 · Cinematic scroll review

Revised the homepage from `52e1dd3` on the existing Phase 07 branch. Removed timed study selection and hero navigation. The same points move through a fold, burst, photograph, wordmark, knot and wave into the live lab. The gallery keeps its 24 sculptures. The seven GLSL background functions follow the same normalized scroll position. A final quiet-frame submission corrects stale WebKit presentation observed during screenshot checks.

Three paired Chromium software runs show 62 to zero median idle hero draws over 2.2 seconds and 44.25 to 33.35 ms median scroll-to-second-callback time. Homepage JS transfer increased. See [measurements, browser recordings and visual review](docs/qa/phase-07-1/README.md). Physical iPhone testing and owner approval remain pending. No production release or Phase 08 work.

Lint, strict types, 140 unit tests, production build and sample decoding passed. The full Chromium and WebKit run passed 72 with two existing skips. The final focused browser rerun passed all 16 including the new visible-frame comparison.

## Phase 07.1 · Owner approval and production release, 2026-12-12

The owner approved the visual redesign and cinematic scroll homepage at `cbcd6679cac8cbf9fdd8818648aff1b72f561740`. This supersedes the earlier visual review status. PR #6 merged into main at `ae5e5fb3b0a0de02efb9161e8158c3649e22831d` without a file change relative to the approved head. Vercel automatically deployed that merge to https://dotify-studio.vercel.app. See [release verification and remaining Phase 08 checks](docs/qa/phase-07-1/README.md#release-verification). Phase 08 has not started.
