# Phase 04 browser captures

These captures show the actual browser viewport and particle output. Desktop Chromium uses software WebGL through ANGLE SwiftShader. The mobile captures use Playwright’s iPhone 13 viewport in Linux WebKit.

| View | Desktop Chromium | iPhone 13 emulation in WebKit |
| --- | --- | --- |
| Landing showcase | [Desktop](desktop-chromium-landing.webp) | [Mobile](iphone-webkit-landing.webp) |
| 2D lettering passed into 3D | [Desktop](desktop-chromium-text-handoff.webp) | [Mobile](iphone-webkit-text-handoff.webp) |
| 3D Studio and procedural sphere, dark theme | [Desktop](desktop-chromium-sphere.webp) | [Mobile](iphone-webkit-sphere.webp) |
| Torus knot | [Desktop](desktop-chromium-knot.webp) | [Mobile](iphone-webkit-knot.webp) |
| Spiral galaxy | [Desktop](desktop-chromium-galaxy.webp) | [Mobile](iphone-webkit-galaxy.webp) |
| Particle heart | [Desktop](desktop-chromium-heart.webp) | [Mobile](iphone-webkit-heart.webp) |
| Imported GLB | [Desktop](desktop-chromium-imported-glb.webp) | [Mobile](iphone-webkit-imported-glb.webp) |
| Source and particles with a shared camera | [Desktop](desktop-chromium-imported-compare.webp) | [Mobile](iphone-webkit-imported-compare.webp) |
| Imported PLY point cloud | [Desktop](desktop-chromium-point-cloud.webp) | [Mobile](iphone-webkit-point-cloud.webp) |
| Extruded typography | [Desktop](desktop-chromium-type.webp) | [Mobile](iphone-webkit-type.webp) |
| Arabic typography relief | [Desktop](desktop-chromium-arabic.webp) | [Mobile](iphone-webkit-arabic.webp) |
| Photographic depth relief | [Desktop](desktop-chromium-portrait.webp) | [Mobile](iphone-webkit-portrait.webp) |
| Visual preset browser | [Desktop](desktop-chromium-presets.webp) | [Mobile](iphone-webkit-presets.webp) |
| Light theme | [Desktop](desktop-chromium-light.webp) | [Mobile](iphone-webkit-light.webp) |
| Forced Canvas recovery path | [Desktop](desktop-chromium-fallback.webp) | [Mobile](iphone-webkit-fallback.webp) |

To reproduce the captures, build the app, install Playwright Chromium and WebKit, and run:

```sh
SPATIAL_SHOTS=/tmp/dotify-spatial npm run test:e2e -- spatial.spec.ts
```

The software backends and the emulated mobile viewport do not provide physical iPhone Safari, hardware GPU, memory pressure or VoiceOver coverage.
