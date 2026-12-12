# Phase 07.1 · Cinematic scroll review

Review on PR #6. Owner approval is pending. The baseline is the previously proposed Phase 07 commit `52e1dd3`, not production.

## Review path

[Desktop recording](desktop.webm) · [Phone recording](phone.webm)

Both recordings drive native page scroll, stop on DOTIFY, reverse, advance to the dimensional form, reverse a second time and enter the interactive conversion lab. The final action switches to Compare and sets the split to 65%. The script controls only the browser scroll position and existing controls. There is no timeline override or offline rendering. Reproduce with `node docs/qa/phase-07-1/capture.mjs http://127.0.0.1:4174` against a Vite preview.

| Scene | Desktop Chromium | WebKit iPhone 13 emulation |
|---|---|---|
| Origin | [Fold](desktop-origin.jpg) | [Fold](phone-origin.jpg) |
| Deconstruction | [Burst](desktop-burst.jpg) | [Burst](phone-burst.jpg) |
| Transformation | [Grace Hopper](desktop-light.jpg) | [Grace Hopper](phone-light.jpg) |
| Typography | [DOTIFY](desktop-type.jpg) | [DOTIFY](phone-type.jpg) |
| Dimension | [Knot](desktop-depth.jpg) | [Knot](phone-depth.jpg) |
| Motion | [Wave](desktop-motion.jpg) | [Wave](phone-motion.jpg) |
| Product | [Compare](desktop-lab.jpg) | [Compare](phone-lab.jpg) |

The Prestige UI reference loaded in Chromium at desktop and phone dimensions for this revision. Observed the grid, orange arc around the product, dotted hands across the desktop composition and stacked illustrations at narrow width. DOTIFY uses its own geometry, scroll distances, photo and typography. No reference assets were copied.

## Matched measurements

[Raw results](measurements.json) · [Harness](measure.mjs)

Three alternating pairs of new page contexts on Linux, Chromium 145.0.7632.6, 1440 × 900 CSS px, DPR 1, four CPU quota, software Canvas and SwiftShader. Run `node docs/qa/phase-07-1/measure.mjs http://127.0.0.1:4175 http://127.0.0.1:4176` against production builds of baseline (index 0) and candidate (index 1) with no other tests running.

| Measure | Phase 07 | Phase 07.1 |
|---|---:|---:|
| Median hero draws in 2.2 s idle | 62 | 0 |
| Median idle animation callbacks/s | 38.85 | 59.98 |
| Median scroll to second frame callback | 44.25 ms | 33.35 ms |
| 95th percentile scroll to second callback | 95.2 ms | 35.7 ms |
| Active frame interval, mean | 25.00 ms | 23.55 ms |
| Active frame interval, median / p95 | 16.7 / 50 ms | 16.7 / 50 ms |
| JS encoded bytes loaded on homepage | 84,584 | 258,721 |

Scroll timing pools eight identical scroll jumps per run. Active intervals pool 50 frame callbacks per run across a 740 px forward and reverse sweep. The same distance covers different content in the two builds. These are browser scheduling proxies, not physical display latency or hardware GPU throughput. The idle count tracks just the primary Canvas or WebGL point pass. The three extra dynamic imports for normal motion increase homepage JS. The entry chunk gzip estimate changed from 84.58 to 84.67 kB.

## Acceptance limits

Physical iPhone Safari, thermal performance, mobile browser toolbar changes, VoiceOver, language proofreading and owner visual acceptance remain open. WebGL fallback uses still artwork and reduced motion skips the pinned journey. The seven original GLSL background functions run in the homepage composition. The separate study gallery retains its Canvas effects. Phase 07 export timings and the mobile Motion review are outside this correction. No production merge or Phase 08 work.

## Checks

- ESLint, strict TypeScript, 140 Vitest tests, production build and Phase 06 sample verification passed.
- Full Chromium and WebKit regression run during implementation with DOTIFY_SCREENSHOTS enabled and one worker passed 72 tests. Two existing WebKit skips cover Chromium-only catalog iteration and CDP touch injection.
- After final portrait and WebKit presentation refinements, the focused production-build rerun passed all 16 checks across both browsers, including the added screenshot comparison. The full suite was not repeated after these refinements.
- Shader tests compare readPixels hashes after a hold, movement in both directions and restoration when WEBGL_lose_context is exposed. A separate check disables WebGL. The final screenshot test compares composited browser frames with normal buffer settings.
- FFprobe decoded 724 desktop frames at 1280 × 800 and 681 phone frames at 390 × 664. Recording cadence includes repeated frames during holds and is independent of rendering throughput.
