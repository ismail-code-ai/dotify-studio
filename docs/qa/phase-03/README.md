# Phase 03 browser captures

Desktop captures are from Chromium at 1440 × 1000. Mobile captures are from Playwright's iPhone 13 profile on Linux WebKit.

| Study | Desktop Chromium | Mobile WebKit |
| --- | --- | --- |
| English text with composition controls | [View](desktop-chromium-english.webp) | [View](iphone-webkit-english.webp) |
| Arabic and mixed-direction multiline text | [View](desktop-chromium-arabic-multiline.webp) | [View](iphone-webkit-arabic-multiline.webp) |
| Arabic artboard, dark theme | [View](desktop-chromium-arabic-canvas.webp) | [View](iphone-webkit-arabic-canvas.webp) |
| French multiline text, light theme | [View](desktop-chromium-french-light.webp) | [View](iphone-webkit-french-light.webp) |
| Transparent SVG wordmark | [View](desktop-chromium-logo.webp) | [View](iphone-webkit-logo.webp) |
| Geometric halftone | [View](desktop-chromium-geometry.webp) | [View](iphone-webkit-geometry.webp) |
| Creative heart | [View](desktop-chromium-heart.webp) | [View](iphone-webkit-heart.webp) |
| Spiral Galaxy and visual presets | [View](desktop-chromium-presets.webp) | [View](iphone-webkit-presets.webp) |

Use `CREATIVE_SHOTS=/tmp/dotify-creative npm run test:e2e -- creative.spec.ts` after building to capture these Studio states again.
