# Phase 02.5 visual verification

These captures use desktop Chromium and Playwright's iPhone 13 profile on Linux WebKit. The baseline is commit `f31f9f5`.

| Screen | Desktop Chromium | iPhone 13 emulation |
| --- | --- | --- |
| Previous landing | [Baseline](before-desktop-chromium-landing.webp) | [Baseline](before-iphone-webkit-landing.webp) |
| Updated landing | [Dark](desktop-chromium-landing-dark.webp) · [Light](desktop-chromium-landing-light.webp) | [Dark](iphone-webkit-landing-dark.webp) · [Light](iphone-webkit-landing-light.webp) |
| Conversion lab | [Demo](desktop-chromium-demo.webp) | [Demo](iphone-webkit-demo.webp) |
| Previous Studio | [Baseline](before-desktop-chromium-studio.webp) | [Baseline](before-iphone-webkit-studio.webp) |
| Canvas and sources | [Workspace](desktop-chromium-canvas-dark.webp) | [Collapsed](iphone-webkit-canvas-dark.webp) · [Half](iphone-webkit-sources-half.webp) · [Expanded](iphone-webkit-sources-full.webp) |
| Styles | [Visual presets](desktop-chromium-styles.webp) | [Visual presets](iphone-webkit-styles.webp) |
| Adjustments | [Dark](desktop-chromium-adjustments-dark.webp) · [Light](desktop-chromium-adjustments-light.webp) | [Dark](iphone-webkit-adjustments-dark.webp) · [Light](iphone-webkit-adjustments-light.webp) |
| Image conversion | [Original](desktop-chromium-Original.webp) · [Particles](desktop-chromium-Particles.webp) · [Compare](desktop-chromium-compare-light.webp) | [Original](iphone-webkit-Original.webp) · [Particles](iphone-webkit-Particles.webp) · [Compare](iphone-webkit-compare-light.webp) |
| Matched RGB comparison | [Original, baseline and updated](rgb-chromium.png) | [Original, baseline and updated](rgb-webkit-emulated.png) |

The test suite covers both orientations at widths of 320, 375, 390, 430, 768, 1024, 1440 and 1920 CSS pixels.
