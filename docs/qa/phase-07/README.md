# Phase 07 visual review

This is a review candidate based on the Phase 06 merge at `2c9deec`. The later [Phase 07.1 release record](../phase-07-1/README.md#release-verification) supersedes this historical approval checklist. In particular, the earlier mobile Motion layout was rejected. View the preview at phone size, open a composition, try each sheet height and review how much artwork is visible while editing.

## Browser evidence

Chromium desktop uses a 1440 × 900 CSS viewport. Mobile screenshots use Playwright WebKit with iPhone 13 emulation. Some mobile shots use device resolution for canvas detail. These are browser captures on Linux. They do not certify physical Safari or hardware frame rates.

| Review | Desktop | Phone |
| --- | --- | --- |
| Homepage and hero | [Dark](desktop-home.jpg) · [Light](desktop-light.jpg) | [Hero](mobile-home.jpg) |
| Interactive studies | [Transformation](desktop-transformation.jpg) · [Conversion lab](desktop-lab.jpg) · [Sculpture](desktop-sculpture.jpg) · [Motion](desktop-sequence.jpg) · [Developer example](desktop-developer.jpg) | [Gallery](mobile-gallery.jpg) |
| 2D Studio | [Image editor](desktop-2d.jpg) | [Canvas](mobile-2d-canvas.jpg) · [Adjustments](mobile-2d.jpg) |
| 3D Studio | [Knot](desktop-3d.jpg) | [Knot after Fit](mobile-3d.jpg) |
| Motion Studio | [Simple](desktop-simple.jpg) · [Advanced](desktop-advanced.jpg) | [Simple](mobile-simple.jpg) · [Medium sheet](mobile-sheet.jpg) · [Expanded](mobile-expanded.jpg) · [Advanced timeline](mobile-advanced.jpg) |
| Export | [Dialog](desktop-export.jpg) | [Fullscreen](mobile-export.jpg) |
| Collection | [Gallery](desktop-gallery.jpg) · [Projects](desktop-projects.jpg) | [Gallery](mobile-gallery.jpg) · [Projects](mobile-projects.jpg) |
| Learning | [Guide](desktop-documentation.jpg) | [Guide](mobile-documentation.jpg) |
| Localization | [Arabic RTL](desktop-arabic.jpg) · [French](desktop-french.jpg) | See the device checklist below |

The following WebM recordings use Chromium automation at desktop or touch viewport sizes. The recordings show the interaction pass during development. Later spacing, preview sampling and timing refinements appear in the stills. FFmpeg decoded each through its final frame.

- [Hero motion and study selection](hero.webm)
- [Scroll transformation in both directions](scroll.webm)
- [Procedural sculpture selection](studies.webm)
- [Touch-sized image editing](editing.webm)
- [Motion playback and level switching](motion.webm)
- [PNG export through download readiness](export.webm)

## What changed

The live study selector evaluates 24 forms and 12 backgrounds locally. The gallery uses 85 lightweight entries across nine categories. Opening a form in 3D samples its base geometry. The showcase's temporary preview settings stay on the homepage. The isolated scroll area and slider select eight distinct chapters. In Studio, the source editor, history and output adapters remain separate from the exhibition.

Local save and reopen checks covered a 25,000-point Motion composition, a 30,000-point spatial form, a text wordmark and the default procedural source in Chromium. Downloading and reimporting each backup restored an editable Motion timeline or a labeled static sampled scene as appropriate. Additional browser tests exercise image persistence and invalid imports. The Phase 06 artifact validator passed using Pillow and ffprobe. The five supplied JavaScript, React JS, React TS, Three.js and GSAP ZIPs installed and built in separate directories. The generated React TS sample also passed TypeScript. See [the artifact set](../phase-06/README.md).

### Regression investigation

- The first portrait import trace was still at 76% worker conversion when the five-second assertion expired. The worker now hoists invariant shape tests, row arithmetic and loop bounds. The import and pixel presentation paths request CPU-friendly Canvas readback. We retained the original timeout. Single-worker runs reduce competing software graphics workloads. Timing samples include contention and cannot isolate the impact of each change.
- An early phone layout exposed a footer extending to 398 px at a 320 px viewport in Chromium. The footer now wraps. Separate reduced-motion probes covered home, Gallery, Projects, Docs, 2D, Motion and 3D at 320, 375, 390, 430, 768, 844, 1024, 1440 and 1920 px in both engines, including 844 × 390. No document-width overflow was observed on the repeat pass. The existing suite also exercises short and tall viewports. Additional Chromium width checks covered Arabic and French at 320, 390, 768, 1024 and 1440 px.
- In WebKit, opening Effects while paused resized the visible canvas from 422 to 323 CSS pixels high. The previous 569-pixel backing store briefly survived the selection. After a layout-synchronous redraw the backing store measured 436 pixels high and restoring Transform produced the same pixel hash at 250, 650 and 1,350 ms. The original comparison and timing remain in the browser suite.
- The first small export preview showed bands in a regularly spaced planar image. Rendering all requested planar marks removes the regular skip pattern. The 25,000-point preview cap remains for larger non-planar scenes. Device-scale screenshots preserve more of the original fine dot spacing than CSS-scale captures.

## Acceptance checklist

1. Visit the Vercel preview unauthenticated where allowed. Check the dot mark, responsive type, live sculpture, light and dark contrast, reduced-motion alternative and portrait sequence in both directions.
2. On a physical iPhone in Safari, turn the device, reveal and hide browser chrome and check the safe areas at both ends. Test one-handed reachability at 320–430 px, full-screen return, touch orbit and pinch, numeric entry, keyboard dismissal and the scrolling inspectors.
3. Open Motion, select a visual preset, change source A and B, expand and collapse the sheet, switch to Advanced, scrub the timeline, add a key, undo, reverse playback and return to Simple. Verify the scroll experience holds position when scrolling stops.
4. Test English, French and Arabic on all routes, including lengthy diagnostics and accessibility names. Review the translations with fluent speakers. The phrase table supports in-place switching and falls back to individual terms or English for unknown messages. Exhaustive translation coverage is unverified.
5. Save, reopen, duplicate and rename a project. Try importing a portable backup on the other origin. Confirm an intentionally invalid import is rejected. Delete only test data.
6. Export transparent PNG, SVG, GIF, a sequence ZIP, model data and a web package. Test cancellation, the Safari share/download flow and the fallback message when a video encoder is unavailable. Check device memory limits.
7. Report visual approval or requested changes before merging. The production URL remains https://dotify-studio.vercel.app.

## Quality gates

ESLint with zero warnings, strict TypeScript, 140 Vitest tests and the Vite production build passed. The full unmodified-timeout browser run used one worker, no retries and the screenshot flag. It completed in 9.1 minutes with 35 desktop Chromium passes and 33 emulated WebKit passes. WebKit skipped its two existing Chromium-specific checks for the exhaustive catalog and native CDP touch sequence. Chromium measured 567 ms from PNG selection to the preview frame markers and WebKit measured 766 ms in this run.

The final language catalog, public repository footer link and shared project import were also checked separately. All eight focused product cases passed against the final build. Both browsers preserved the selected particle mode across the three languages, displayed localized JPEG guidance and reported an unsupported .dotify version in the chosen language. The footer fit all nine tested widths in both browsers in English, Arabic and French.

## Matched local measurements

Chromium 145.0.7632.6 on the Linux cloud runner at 1440 × 900, CPU Canvas and software graphics. The [measurement script](measure.mjs) alternates three fresh browser contexts per build against Vite previews on localhost. Values are medians. Scroll pools eight two-animation-frame probes per context. The JS number is the browser resource transfer size for initial scripts, including transfer overhead. Heap is a single JS heap sample after scrolling and excludes GPU memory. [Raw measurements](measurements.json)

| Metric | Phase 06 | Phase 07 |
| --- | ---: | ---: |
| Initial JS bytes | 79,037 | 84,884 |
| Load event, ms | 55.1 | 51.5 |
| First contentful paint, ms | 196 | 196 |
| Animation frame callbacks per second | 60.2 | 31.8 |
| Hero Canvas draws per second | Static opening | 27.6 |
| Scroll to second callback, ms | 33.3 | 48.7 |
| JS heap, MiB | 3.6 | 4.0 |
| Studio zoom click to 115% readout, ms | 79.7 | 95.0 |
| Export click to preview canvas, ms | 380.3 | 414.6 |
| PNG export to Download action, ms | 130.2 | 240.9 |

Hero draws count actual Canvas clears and the 2.2 second sample includes scheduler adaptation. Callback frequency is distinct from rendered artwork frequency. The zoom and export times include Playwright actionability and browser scheduling. The PNG measurement ends at download readiness and excludes disk I/O. These software samples cannot predict hardware or iPhone performance.

The built entry increased from 241,218 to 256,728 uncompressed bytes. Vite reports 84.58 kB gzip for the new entry. French and Arabic share a lazy 26.38 kB gzip dictionary. Gallery, Guide and Projects add approximately 1.55, 1.71 and 3.18 kB gzip for their respective route modules, excluding shared dependencies. Three.js and encoders remain deferred.

The opening sculpture added 5,847 transferred JS bytes. Paint timing was unchanged in this sample, while animation callbacks, the two-frame scroll probe, zoom and export timings were worse. The median PNG readiness difference was 110.7 ms. Software scheduling varied between runs. These results warrant a hardware check and do not establish a universal regression or speedup.
