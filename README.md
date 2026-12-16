# DOTIFY STUDIO

[Open the editor](https://dotify-studio.vercel.app/studio) · [Gallery](https://dotify-studio.vercel.app/gallery) · [User guide](https://dotify-studio.vercel.app/docs) · [Contribute](CONTRIBUTING.md) · [Report a security issue](SECURITY.md)

Create particle artwork from images, lettering, logos, shapes and 3D models. Animate it, save a project in this browser, or export creative assets and website integrations. Processing stays on the device.

![DOTIFY Studio desktop image editor](docs/qa/phase-07/desktop-2d.jpg)

### Try a first project

Open **Sources → Text**, enter a word in Arabic, French or English, choose a preset in **Styles**, then export a PNG. To experiment with animation, open [Sphere to Cube](https://dotify-studio.vercel.app/studio?motion=6) and drag the playhead. No account or API key is required.

## Development

Use Node.js 22.13+, 24, or 26+.

```sh
npm ci
npm run dev
```

Open http://localhost:3000/. The editor is at `/studio`. Find the collection at `/gallery`, local projects at `/projects` and searchable guidance at `/docs`. Existing `/presets` links still work.

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install --with-deps chromium webkit
npm run test:e2e
```

## Static hosting

Production runs on Vercel Hobby at [dotify-studio.vercel.app](https://dotify-studio.vercel.app/). Vercel tracks the GitHub repository `ismail-code-ai/dotify-studio` with `main` as the production branch. The route rewrites in `vercel.json` support direct links to the Studio, preset gallery and guide.

Build with `npm run build` and serve `dist/`. Configure static hosting to serve `index.html` for application routes while serving real assets directly. The build targets a site root. No server processing is required.

See [MASTER-PLAN.md](MASTER-PLAN.md), [ARCHITECTURE.md](ARCHITECTURE.md), [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md), and [PROGRESS.md](PROGRESS.md).

## Licenses

The original DOTIFY STUDIO source code is available under the [MIT License](LICENSE). Keep its copyright and permission notice with copies or substantial portions of the software.

Third-party libraries, fonts, photographs and the bundled CC0 models have separate terms. See [Third-party and asset notices](THIRD_PARTY_NOTICES.md) before redistributing a build or an exported project.

## Browser test captures

```sh
DOTIFY_SCREENSHOTS=docs/qa npm run test:e2e
```

Browser tests use the production build. The iPhone-sized browser project emulates an iPhone 13 using WebKit.

## Phase 02 image workflow

Open Studio → Sources. Choose a sample, drop a file or select Import image. Pick an image preset in Sources or adjust processing in Properties. Select Compare and move the divider with a pointer or the arrow keys. Reset restores the image defaults. Remove image returns to procedural editing.

The astronaut sample is NASA’s public-domain photograph of Eileen Collins, distributed by [scikit-image](https://scikit-image.org/docs/stable/api/skimage.data.html#skimage.data.astronaut). The Summit SVG is original artwork. Both ship locally. To capture the image workflow after building, run `IMAGE_SHOTS=docs/qa/image npm run test:e2e -- images.spec.ts`.

## Phase 02.5 workspace

On the landing page, use the conversion lab to import or try a bundled source. Continue in Studio carries that image and its settings in memory for the current tab. Scroll the portrait study to see the render modes and dispersion. Reduced-motion preferences hold the sculpture still. Use the previous and next controls to explore the forms.

On mobile, Sources manages imports, Styles shows rendered preset thumbnails, and Adjustments groups controls into Particle appearance, Tone, Color, Advanced and Image preparation. Swipe the sheet handle or use its accessible expand button. Pinch and pan the image canvas or double-tap to fit. The toolbar also has explicit zoom, fit and fullscreen controls.

Undo and Redo cover edits to the active source. Use Ctrl or Command + Z, Shift + Ctrl or Command + Z, or Ctrl + Y. Ctrl and Command shortcuts preserve native text editing inside numeric inputs. Auto Enhance can switch between previous and adjusted settings. Image preparation can crop, rotate, flip and erase parts of the image without changing the source file.

The Grace Hopper photograph is a public-domain U.S. Navy image bundled from [Matplotlib's sample data](https://github.com/matplotlib/matplotlib/blob/v3.10.0/lib/matplotlib/mpl-data/sample_data/grace_hopper.jpg). The six illustrated subjects are original artwork. To regenerate the static studies and presets, run `node scripts/generate-studies.mjs` with Playwright Chromium installed. For the RGB visual comparison and timing script, run `node scripts/compare-conversion.mjs` with Chromium and WebKit installed.

## Phase 03 typography, logos and shapes

Open **Sources → Text** for lettering, or **Sources → Shapes** for geometric shapes, creative silhouettes and repeating 2D patterns. The active source has its own controls in **Adjustments**. Choose a visual recipe in **Styles** or open an editable study from the landing page. Every preset can be changed after selection, and the preview and history controls work with the new sources.

**Sources → Logos** accepts a transparent PNG or simple SVG and fits the visible artwork. Use **Logo conversion** for silhouette, outline, filled or original-color marks. The SVG allowlist still rejects scripts, asset references, embedded images and unsupported elements. Prepare lettering in Text, or convert it to paths before importing it as SVG.

English, French, Arabic and mixed-script lettering use local fonts. Space Grotesk, Inter, IBM Plex Mono, Bebas Neue, Playfair Display, Orbitron, Cairo, Tajawal, IBM Plex Sans Arabic and Noto Sans Arabic are available. Arabic text uses the chosen Arabic-capable face or Noto Sans Arabic as fallback. Arabic lines keep native spacing to preserve joining, and automatic direction is resolved for each line. Fontsource extracts for the seven additional families use version 5.3.1 and retain their SIL Open Font License notices in `public/licenses/`. Extra font files load when used.

Use up to 360 Unicode code points across eight lines. Oversized compositions fit within the artboard before positioning. Run `node scripts/generate-creative.mjs` to regenerate the 16 local thumbnails with Chromium installed.

| Shape family | Sources |
| --- | --- |
| Geometry | Circle, Square, Rectangle, Triangle, Pentagon, Hexagon, Octagon, Diamond, Star, Ring |
| Creative | Heart, Crescent moon, Infinity symbol, Spiral, Wave, Flower, Cross, Arrow, Abstract blob, Cube outline, Sphere silhouette |
| Patterns | Dot grid, Radial pattern, Concentric circles, Spiral galaxy pattern, Wave grid, Checkerboard, Noise field |

Generated sources share Classic Halftone, Ordered Dithering, Floyd–Steinberg Dithering, Stippling, Pixel Dots, Edge Particles and RGB Particles. RGB takes its color from the source, so a white text or shape mask has neutral RGB. The foreground picker controls color in the other compatible modes. Logos can retain their imported colors through Original color.

## Phase 04 3D workspace

Open **Sources → 3D** or go to `/studio?space=3d`. Start with a procedural source, select a visual preset or drop a local model. Select **Original**, **Particles**, **Wireframe**, **Compare** or **Transparent** to choose how to inspect the scene. Compare shares one camera across both panes. Drag to orbit, scroll or pinch to zoom, and use two fingers or right-drag to pan. Camera presets, fit, reset, zoom and fullscreen are also available as buttons. On mobile, use the Sources, Styles and Adjustments sheets.

| Geometry family | Editable sources |
| --- | --- |
| Basic | Sphere, Cube, Torus, Cone, Cylinder, Pyramid, Icosahedron, Octahedron |
| Mathematical | Torus knot, Möbius strip, Helix, Double helix, Fibonacci sphere, Superellipsoid, Parametric wave surface, Three-dimensional spiral |
| Creative | Spiral galaxy, Saturn-inspired planet, Orbital system, Particle heart, Abstract sculpture, Twisted ribbon, Particle tunnel, Organic blob |

The importer supports static GLB and self-contained glTF 2.0 triangle and point models, ASCII OBJ meshes, ASCII and binary STL, and ASCII or binary PLY triangle, quad and point data. Nested transforms, vertex colors and supported base material colors are retained. Import is limited to 12 MiB, 64 parts, 220,000 vertices, 220,000 triangles and a 48 MiB decoded geometry budget. OBJ and STL use tighter triangle limits because they expand vertices. External dependencies, texture maps, material libraries, compressed or animated glTF, skins and morph targets are rejected or unsupported. PLY point clouds use vertex sampling.

Use **Particles** to select a sampling method, density, seed, surface offset or shell thickness. Surface selection is area-weighted. Volume supports one closed, consistently wound convex mesh within a practical verification budget. Other shapes show an explanatory surface fallback. **Appearance** and **Colors** edit mark size, softness, six mark shapes, fog, blending and eight color modes. **Quality** provides manual profiles, with a measured-in-use Auto option and conservative limits in Canvas fallback.

Use **Make 2.5D from source** in the 2D editor to bring a prepared image, text, logo or shape into the spatial workspace. Choose luminance displacement, relief, extrusion or layered depth, then adjust depth, edge emphasis and surface density. Relief derives from flat source data.

WebGL 2 is needed for full effects and shaded originals. If it is unavailable or lost, a Canvas preview projects the current 3D coordinates with a smaller draw budget and wireframe originals. Edits are preserved and the viewport returns to WebGL when the context is restored. Local 2D workflows stay available.

The four bundled models are original CC0 geometry and regenerate with `node scripts/generate-3d-models.mjs`. Three.js is pinned to 0.183.0 under MIT. See the [model license](public/models/LICENSE.txt) and [Three.js license](public/licenses/Three.js.txt).

## Phase 05 motion

Open Motion Studio from Sources in either editor or visit `/studio?motion=6` for Sphere to Cube. Each handoff captures the current output. Return to Studio to prepare another source and reopen Motion. Choose the two captures under Source A and Source B, set Effect to Morph and drag the playhead. Local captures are held in this tab for the session. Selecting a preset loads a new editable composition. Undo restores the previous one.

Use **Effects** to set the selected clip's boundaries or move it. Drag its body to reposition, or type Move to. Tracks run from top to bottom. Choose **Keys**, select a property, seek and add a key. Select a diamond or time button to navigate and change its value and outgoing ease. Rotations use degrees. Morph and opacity use 0–1. The camera paths create editable Transform tracks. A later keyed property takes priority over earlier keys for that property.

**Timing** controls duration, preview rate, speed, snapping and loop range. Ping-pong retraces any animation. Infinite wraps directly, so use periodic effects with matching start and end settings for seamless cycles. **Pointer** applies a live field to the viewing plane. **Scroll** maps movement within the viewport to time. Use the inner scroll bar or touch, and switch off pinning to let the viewport travel with the section. Exit Scroll Motion to return to the playback clock. On phones, scroll the tool strip horizontally and tap the selected tab to close the sheet.

The preset gallery includes formation and destruction, shape and lettering morphs, interactive fields, atmospheric studies and scroll examples. All 44 effects operate on planar and spatial sources. Camera projection changes how depth is seen. The local browser recording and visual samples are in [Phase 05 QA](docs/qa/phase-05/README.md).

## Export artwork

Choose **Export** in Studio, 3D or Motion. Pick a format and quality, review the preview, then choose **Export** and **Download**. On a phone use the orange download icon. All rendering and encoding stay on your device.

- **Images** supports PNG, JPEG, native WebP when available and editable SVG paths. Use Transparent for alpha and Advanced settings for custom framing and shape overrides.
- **Animation & video** uses a Motion timeline. Choose GIF, a numbered PNG sequence ZIP, or WebM and MP4 when the browser supports the requested encoder. Specify a start and exclusive end in seconds. Scroll becomes forward timeline time. Live pointer history is excluded.
- **3D & point clouds** writes PLY, XYZ, CSV, JSON or GLB points. GLB viewers must support glTF POINTS. SVG is a 2D camera projection.
- **Developer code** produces a standalone HTML file or a ZIP for JavaScript, React JSX or TSX, Three.js or GSAP ScrollTrigger. Inspect and copy files after export. For a ZIP, extract it, use Node 24, run `npm install`, then `npm run dev` or `npm run build`. Deploy the resulting dist directory to a static host. The isolated Canvas preview represents the selected artwork. Test the installed framework on your target device.
- **Project files** saves a versioned .dotify snapshot with embedded particle sources. Import it here to adjust output and export again. Import a Motion file from Motion Studio and choose **Edit imported timeline** to resume editing tracks. Keep original photos, logos and models separately for source changes.

[Compatibility, benchmarks, validation and downloadable examples](docs/qa/phase-06/README.md) · [Portable scene specification](ARCHITECTURE.md#portable-scene-v1)

## Phase 07.1 · Approved release

The owner approved the cinematic homepage and visual redesign on 2026-12-12 at [cbcd667](https://github.com/ismail-code-ai/dotify-studio/commit/cbcd6679cac8cbf9fdd8818648aff1b72f561740) in [PR #6](https://github.com/ismail-code-ai/dotify-studio/pull/6). Visit the [homepage](https://dotify-studio.vercel.app/) or [Studio](https://dotify-studio.vercel.app/studio). See [release checks and remaining verification](docs/qa/phase-07-1/README.md#release-verification).

Scroll the homepage in either direction to move from the folded sculpture through a photographic surface, DOTIFY lettering, a knot and a wave. Stop to hold the frame. Use **Try the demo** to skip to the conversion lab. With reduced motion the opening illustration stays still. The conversion lab lets you compare a source and result before handing the work to Studio. The live sculpture browser has 24 forms and 12 procedural backgrounds. Its Studio link opens the base form as editable point geometry. The lighting, noise and other presentation controls in the browser are preview settings.

- **Gallery** filters by category and name. Save favorites with the heart, open the detail view and follow its Studio link.
- **Studio** has a collapsible source column and a resizable adjustments panel. Use the arrow keys on the divider or drag it. On phones, choose a tool along the bottom and expand, reduce or close its panel.
- **Motion** opens in Simple mode from the editor. Choose a preset, two sources, timing, strength and playback direction. Advanced exposes effects, camera, keys, pointer, scroll settings and the timeline. Switch without losing edits. Existing numbered Motion links retain their advanced starting view. Add `&simple=1` to start with Simple. On a phone close the sheet to see the timeline.
- **Export** starts with format, quality and output controls. Expand the advanced section when needed. Browser encoder support still determines video availability.
- **Language** switches English, French and Arabic. Arabic mirrors the interface and keeps code and numeric controls left to right. Preferences and favorites stay in this browser.

### Keeping work

Use Save and give the work a name. Saving again with the same name updates the open record. Entering a new name creates another record. The Projects page supports search, recent or name sorting, rename, duplicate, download, confirmed deletion and .dotify import. Each origin has separate storage. A Vercel preview cannot see the projects saved on the production origin.

**Clearing site data or losing the browser profile can remove everything.** Export .dotify backups and retain original files. If a write fails, use Export before freeing space. Local saves keep decoded pixels or generated source descriptions, supported 3D geometry and camera state, or a Motion project and matched point pairs. They do not archive undo stacks or live gestures. Imported static .dotify files reopen in the preview and export dialog. Imported Motion timelines remain editable with sampled sources.

[Phase 07.1 scroll review](docs/qa/phase-07-1/README.md) · [Phase 07 review, videos and testing](docs/qa/phase-07/README.md)

The homepage uses GSAP 3.13.0 and ScrollTrigger under the [GSAP Standard no-charge license](https://gsap.com/standard-license/). Copyright 2008–2025 GreenSock. Both are bundled locally.
