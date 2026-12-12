# Phase 06 · Export validation

## Browser results

The test environment was Linux with Chromium 145, SwiftShader software rendering and Playwright WebKit 26.0 using the iPhone 13 profile. The observations below do not establish hardware or physical Safari compatibility.

| Target | Chromium | Emulated WebKit | Scope |
| --- | --- | --- | --- |
| [PNG](sample.png), [JPEG](sample.jpeg), [WebP](sample.webp) | Decoded | Decoded | PNG and WebP allow alpha. JPEG flattens. Native WebP encoding is conditional. |
| [SVG](sample.svg) | Parsed | Parsed | Paths support circle, square, cross, diamond and ring. Camera projection only. Grouping affects overlaps. |
| [GIF](sample.gif) | Encoded | Encoded | Up to 256 palette entries, one transparent index, centisecond delays. Some viewers clamp high rates. |
| [WebM](sample.webm), [MP4](sample.mp4) | VP8 and AVC | Neither encoder available | Silent opaque WebCodecs output. No real-time fallback. |
| [PNG sequence](sequence.zip) | ZIP decoded | ZIP decoded | Start inclusive, end exclusive. Manifest includes the timeline and export settings. |
| [PLY](sample.ply), [XYZ](sample.xyz), [CSV](sample.csv), [JSON](sample.json), [GLB](sample.glb) | Generated and parsed | Shared writer | XYZ includes RGB. GLB carries position and RGBA in POINTS mode. The other three include ID, screen radius and available normals. |
| [Portable v1](scene.dotify) | Reopened | Reopened | Sampled source data and settings. Motion timelines can reopen for editing through Motion. |
| [HTML](sample.html), [JS](JavaScript.zip), [React JS](ReactJS.zip), [React TS](ReactTS.zip), [Three.js](Three.js.zip), [GSAP](GSAP.zip) | Standalone and installed builds rendered | TSX ZIP and preview verified | Isolated Studio preview uses the Canvas player. Installed packages use the selected framework. |

At 512 × 512, 24 FPS and 3 Mbps, Chromium accepted vp8 and avc1.420034. WebKit rejected both. WebGL 2 reported maximum renderbuffer dimensions of 8192 and 16384 respectively. The dialog probes the actual browser configuration. Try PNG frames when neither codec works.

**Boundaries.** Particle exports use the source samples and a separate Canvas renderer. GPU softness, glow, depth fog, fade and material-specific blending are approximations or absent. Motion uses additive Canvas compositing. SVG uses standard path compositing. Point coordinates are independent of the viewing camera. Static 3D coordinates are in source model space. The camera projection includes the editor's model transform. Flat inputs produce planar data, including the projected procedural view. Mesh reconstruction, audio, gesture recording, arbitrary scripts and restoration of raw imported assets are unsupported.

The portable schema is documented in [architecture](../../../ARCHITECTURE.md#portable-scene-v1). The first release accepts v1 only. Use the original sources for resampling or rebuilding static work. Timeline imports retain two matched arrays in the current page with a two-project session budget. Scrub, speed, loop and pin settings belong to the interactive player. Media exports sample the chosen interval forward at the output clock. Live pointer effects require an enabled Motion pointer mode. The native Canvas integration uses direct vertical scrolling. GSAP supports optional smoothing and pinning. Horizontal Motion preview becomes vertical scrolling. The Three.js player uses projected circular point sprites. Its drag control rotates samples and wheel zoom is disabled in scroll mode.

## Visual record

[Desktop](desktop.png) · [Mobile](mobile.png) · [Light](light.png) · [Photo](desktop-photo.png) · [Spatial](desktop-spatial.png) · [Image](settings-PNG.png) · [Video](settings-WebM.png) · [Unavailable codec](mobile-video.png) · [GIF](settings-GIF.png) · [Point data](settings-GLB.png) · [Import](import.png) · [Progress](progress.png) · [Cancellation](cancel.png)

| Integration | Studio | Independent render |
| --- | --- | --- |
| HTML | [Code](code-HTML.png) | [Offline](render-HTML.png) |
| Vanilla JS | [Code](code-JavaScript.png) | [Built](render-JavaScript.png) |
| React JSX | [Code](code-ReactJS.png) | [Built](render-ReactJS.png) |
| React TSX | [Code](code-ReactTS.png) | [Built](render-ReactTS.png) |
| Three.js | [Code](code-Three.js.png) | [WebGL](render-Three.js.png) |
| GSAP | [Code](code-GSAP.png) | [Mid-scroll](render-GSAP.png) |

## Independent validation

The samples use the sphere-to-cube study with 4,000 particles. Run `python3 docs/qa/phase-06/verify.py` with Pillow and ffprobe installed. Pillow decoded the three raster files at 512 square and found an alpha minimum of zero in PNG. Twelve distinct GIF frames totalled 1,000 ms. ffprobe counted 24 frames and 1.000 s each for VP8 and H.264. Python checked all ZIP CRCs, decoded 24 numbered PNGs and checked their manifest. ElementTree counted 4,000 SVG paths. JSON, CSV, PLY and XYZ coordinates agreed with the GLB binary floats to four decimal places. Unit tests also round-trip the point writers through Studio's independent Three.js importers. Motion samples are compared against particleFrame at fixed timestamps including both endpoints. Exact pixel identity with the WebGL material is not expected.

Each npm ZIP was extracted outside the checkout, installed with npm and built with Vite. The TSX project also passed its own strict TypeScript check. The static builds were served to isolated Chromium pages at 640 × 720. HTML ran as a local file. Under reduced motion the HTML, JavaScript and React samples each reported 17,010 red-channel pixels above 30 and the same stable pixel hash. The Three.js page rendered a visible cloud in WebGL 2. For GSAP, scrolling 0 → 900 → 1500 → 900 → 900 → 0 reproduced the same hashes at both repeated offsets. No scroll input left the picture stationary.

## Performance measurements

One matched local run used the d8d9888 production build then the Phase 06 candidate, Chromium 1280 × 900, software WebGL and CPU Canvas. The runner opened /studio?motion=6 and waited for the reported count after each edit. Initial Motion readiness took 1264 and 1075 ms. Single samples include scheduling, browser automation, worker startup and cache effects. They do not demonstrate a speedup. Export wall times run from initiating export until the Download action. No download or disk time is included.

| Particles | Phase 05 match + draw ms | Phase 06 match + draw ms | PNG 1080p ms | SVG ms | GLB ms |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 10,000 | 143 | 156 | 276 | 223 | 101 |
| 25,000 | 214 | 207 | 219 | 384 | 169 |
| 50,000 | 225 | 235 | 315 | 884 | 303 |
| 100,000 | 345 | 341 | 832 | 1615 | 267 |
| 250,000 | 844 | 839 | 901 | capped | 404 |
| 500,000 | 1408 | 1359 | 1947 | capped | 993 |

At 10,000 points PNG took 232 ms at 2560 × 1440 and 333 ms at 3840 × 2160. For 0.5 seconds of 512-square motion, GIF at 12 FPS took 505 ms, WebM at 24 took 823 ms, MP4 at 30 took 885 ms and the PNG ZIP at 60 took 1330 ms. A JavaScript package ZIP took 397 ms. GIF cancellation took 89 ms through the UI.

A 10 ms main-page timer observed largest gaps of 83 ms during GIF, 16 ms during WebM, 15 ms during MP4, 21 ms during sequence generation, 105 ms during code generation and 322 ms during the 100k SVG job. Main-page JS heap peaked at 68 MB sampled during 500k GLB export. Worker, native, GPU and total process peaks were not measured. Large serialization, previews and Blob assembly can still cause visible stalls.

### Size and safety

Vite 7.3.8 reported the initial JS entry at 240.16 → 241.22 kB raw and 78.43 → 78.74 kB gzip. Studio changed from 24.00 to 25.33 kB. Motion changed from 35.23 to 27.56 kB with an 8.72 kB shared evaluator chunk. ThreeStudio changed from 61.59 to 61.26 kB. The dialog is 23.61 kB raw and 10.27 kB gzip. Lazy worker sizes are 7.91 kB GIF, 69.38 kB media, 73.71 kB data and 515.28 kB code including the standalone player. ZIP and muxer chunks are 33.34, 27.20 and 31.18 kB raw.

The presets include 512², 1080², 1920 × 1080, 2560 × 1440, 3840 × 2160, 1080 × 1920, 2160² and 1080 × 1350. Custom output is limited to 8192 per side and 16,777,216 pixels, or 8,388,608 with a coarse pointer. The browser may enforce lower limits. At most 1,200 frames and 1.2 billion aggregate pixels are accepted. GIF uses 96 million aggregate pixels or 32 million on touch devices. The sequence cap is 128 MiB compressed PNG data. Estimated video data is capped at 96 MB. Project, code, SVG and text limits prevent silent quality reductions. ZIPs and video buffers must fit in memory. Cancel and choose a smaller interval if needed.

### Licenses

The installed packages gifenc 1.0.3, fflate 0.8.4, webm-muxer 5.1.4, mp4-muxer 5.2.2 and the esbuild 0.28.2 build tool declare MIT. Both muxers are deprecated upstream and pinned here. The new WebCodecs and File System Access type packages are MIT. Browser notices live under public/licenses. Generated projects pin Vite 7.3.8, React and React DOM 19.1.10 or Three.js 0.183.0 as needed (MIT). TSX uses TypeScript 5.9.3 (Apache-2.0) and MIT React types. GSAP 3.15.1 with ScrollTrigger uses the [standard no-charge license](https://gsap.com/standard-license/). GSAP is installed by the example project. It is not bundled into Studio or sold as a plugin.

## Manual production and device checks

1. Open https://dotify-studio.vercel.app and /studio in a signed-out browser. Confirm the export section and the three sample downloads.
2. On physical iPhone Safari check portrait and landscape, both themes, safe areas, keyboard access and long settings. Test images, Arabic text, logos, imported models and undo.
3. Save a transparent PNG to Files, inspect the alpha, open a GIF and unpack a short PNG ZIP. Verify numbered frames, correct dimensions and no UI overlays.
4. Check actual video availability. Play supported downloads, verify timing, cancel a longer job and retry. Test memory pressure with progressively larger output and reopen the dialog.
5. Import a .dotify snapshot, resume the Motion timeline, test a malformed project, and confirm export still works. Check generated integrations in Safari with reduced motion and forward and reverse scroll. Compare the GitHub main SHA with the Vercel production deployment.

### Studio comparison

Chromium rendered the 4,000-point sphere-to-cube morph at 2.16 seconds in both the Motion viewport and a downloaded 970 × 722 PNG. With a red-channel threshold above 18, the viewport bounds were (230, 113) to (724, 609). The decoded PNG bounds were (229, 112) to (725, 609). Cosine similarity of the 12 × 12 red-intensity grids was 0.99958. This compares one pose and camera, not every effect or GPU.
