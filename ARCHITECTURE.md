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
