# Architecture

React owns routing, layout, and accessible controls. Vite builds a static client. TypeScript checks all application and test code.

- `pages/` owns the landing, presets, and guide.
- `editor/` owns the procedural workspace and its editing state.
- `components/` contains brand, interface, and canvas lifecycle components.
- `engines/` generates independent, deterministic scene geometry.
- `particles/` projects and paints scenes using Canvas 2D.
- `hooks/` coordinates theme and platform preferences.
- `tests/` covers deterministic behavior and browser entry points.

The procedural engine emits points with coordinates, luminance, and a seed-derived random value. Projection and drawing are independent of React. A caller can import the engine module, generate a scene, and pass it to the renderer with viewport dimensions and a view configuration. Browser lifecycle, UI, and persistence stay outside the engine. The renderer accepts a Canvas 2D context, backing-buffer dimensions, and an optional pixel ratio. It paints in backing pixels to keep the view centered at high pixel density across browser engines. The component caps the pixel ratio at 2 and schedules drawing only on a change.

New workers, shader, animation, exporter, and locale modules belong in their own directories when implemented.

## Image processing

The Studio hook in `src/editor/ImageTools.tsx` owns import cancellation and preview state. The importer in `src/engines/importImage.ts` checks byte counts and raster headers, restricts SVG elements and attributes, validates decoded dimensions, draws a bounded source to Canvas 2D and releases the temporary URL. A failed replacement keeps the previous source available.

Call `convert(imageData, settings, compact, onProgress)` from `src/engines/image.ts` with RGBA bytes and settings based on `defaults`. The function averages alpha-weighted cells, adjusts luminance and applies the selected algorithm. Ordered dithering uses a 4 × 4 Bayer matrix. Floyd–Steinberg distributes quantization error to four neighbors. Mark coverage is rasterized into transparent RGBA bytes. The result contains width, height, data and emitted mark count. The editor composites the background separately.

The module worker receives a structured clone of the bounded source and transfers the output buffer back. Edits coalesce for 45 ms. Cleanup terminates obsolete workers. Compact mode is chosen at import for widths through 820 CSS pixels or devices reporting four or fewer hardware threads. Source sampling caps the longest side at 900 or 1440 pixels. Preview drawing caps it at 1200 or 1800 pixels with approximate budgets of 72,000 or 160,000 sample cells. A cell can emit three RGB marks. These budgets only apply to preview.
