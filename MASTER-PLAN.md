# Master plan

| Phase | Branch | Scope |
| --- | --- | --- |
| 01 | feat/phase-01-foundation | Design system, landing page, editor shell, responsive themes, procedural Canvas preview, and verification |
| 02 | feat/phase-02-image-engine | Safe local decoding, luminance sampling, seven image modes, live controls, and source comparison |
| 03 | feat/phase-03-typography-shapes | Text rasterization, full shape library, history, and project settings |
| 04 | feat/phase-04-3d-particle-engine | Local model import, 24 procedural geometries, 2.5D relief, spatial sampling, interactive viewport, and fallback |
| 05 | feat/phase-05-motion-system | Motion presets, playhead controls, and deterministic reversible scroll effects |
| 06 | feat/phase-06-export-system | Validated media, vector, point-cloud, and independent developer exports |
| 07 | feat/phase-07-product-experience | Expanded gallery and docs, localization, accessibility, and local projects |
| 08 | feat/phase-08-final-qa | Browser and output validation, security review, performance measurement, and hosting documentation |

Each phase requires lint, typecheck, unit tests, a production build, functional browser checks, and desktop and mobile captures. Only verified capabilities appear as available in the product. New phases and public releases require user approval.

Phase 02 should build on the procedural renderer boundary. Add a local decode and sampling path with size, pixel-count, and SVG resource validation, benchmark worker messaging, and verify before-and-after behavior on Chromium and mobile WebKit.

## Corrective milestone 02.5

Branch `feat/phase-02-5-experience-overhaul` builds on Phase 02 and adds the conversion-focused landing page, native-style mobile workspace, image preparation, bounded history, visual presets and RGB corrections. It includes desktop and emulated WebKit verification, before-and-after captures, a preview deployment and a gated production merge. The eight development phases retain their existing numbering and scope.

## Phase 03 delivery scope

Phase 03 adds local multilingual text rasterization, 28 two-dimensional shape and pattern sources, a safe PNG/SVG logo workflow, 16 editable visual presets and landing gallery links. It extends the shared worker-backed editor and keeps the later model, motion and export phases separately gated.

## Phase 04 delivery scope

Phase 04 adds an opt-in spatial workspace with original, particle, wireframe and synchronized comparison views, editable 3D studies and secure static model import. A 2D source can feed an explicitly labeled 2.5D displacement or extrusion. Spatial buffers retain seed and source metadata for future phases. Motion, timelines and exports keep their existing phase gates.

## Phase 05 delivery scope

The Motion workspace adds a seekable particle timeline, editable keys, camera paths, live pointer interaction, isolated scroll preview and local source correspondence. The versioned project and evaluator are the boundary for future exports. Phase 06 remains gated.

## Phase 06 · Local export and integration

Export is available from the planar, spatial and Motion headers. The release covers stills, projected paths, time-sampled animation, conditional browser video, point data, portable sampled scenes and independent website packages. [QA and sample files](docs/qa/phase-06/README.md) document compatibility boundaries. The local library and dashboard remain out of scope.

**Unresolved design issue for the final redesign and QA phase.** The owner is dissatisfied with Motion Studio on mobile. Revisit timeline density, panel navigation, touch targets and available canvas space with the owner on a physical phone. The Phase 06 fullscreen export dialog leaves the Motion layout intact.

## Phase 07 · Visual redesign and local creation

The review branch builds on Phase 06 merge 2c9deec. It includes the interactive exhibition, procedural surfaces and backgrounds, Studio panels, two Motion levels, local Projects, Gallery, documentation, language switching and the revised export presentation. Phase 06 export formats and decoder checks remain in scope for regression testing.

**Approval pending.** The previous mobile Motion layout was rejected. Review the new full-width preview, playback controls, expandable timeline and editing sheets in both orientations. See [the visual review](docs/qa/phase-07/README.md). The automatic preview is the review target. Keep production on accepted main until the owner explicitly approves the design and required checks pass. Phase 08 has not started.

### Phase 07.1 · Cinematic scroll review

Corrective homepage milestone within Phase 07 and PR #6. Replace autoplay with reversible scroll, verify shader output and provide browser evidence. The owner approved the visual redesign on 2026-12-12 at `cbcd667`. Phase 08 remains separate and has not started.
