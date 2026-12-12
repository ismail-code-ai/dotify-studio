# Motion verification

[Desktop morph](desktop-morph.png) · [Mobile](mobile.png) · [Timeline and camera](camera-keys.png) · [Mobile keys](mobile-keys.png) · [Presets](presets.png) · [Explosion](explosion.png) · [Reconstruction](reconstruction.png) · [Lettering](type.png) · [Arabic](arabic.png) · [Pointer](interactive.png) · [Scroll](scroll.png) · [Light](light.png) · [Reduced motion](reduced.png) · [Canvas](fallback.png) · [Recorded session](session.webm)

The captures and recording use Chromium on Linux, including a resized phone viewport. They predate final brightness and opacity tuning. The recording includes navigation and load time. The separate iPhone 13 browser tests use Linux WebKit emulation.

## Software rendering performance

Run `node scripts/benchmark-phase05.mjs` against a production preview at port 4174. Chromium 145 ran headlessly on this cloud CPU with ANGLE SwiftShader, 1440 × 1000, DPR 1. The host also ran build jobs during the first group and another benchmark during the final group. Comparisons between groups are sensitive to contention. Preview settings were tuned after capture.

Ready measures changing the count through the UI to the first draw with that count, including worker startup, sampling and transfer. Match is the worker time for ordering and pairing both inputs. Each ready and match value is a single observation. Seek measures 3 passes of 10 discrete seeks each, through submission as observed by the next browser frame. The 2-second playback probes used adaptive quality. Intervals above 25 ms indicate missed 60 Hz budgets. This does not measure compositor drops directly. All rows showed one WebGL draw and one geometry. The coarse Chromium heap reading stayed at 13.4 MB and excludes GPU and worker memory.

| Scene | Points | Ready ms | Match ms | Seek median / p95 ms | Mean FPS | Frame median / p95 ms | Over 25 ms | Final points |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Breathing | 10000 | 147 | 15.3 | 16.6 / 93.3 | 8 | 104.8 / 241.5 | 14 | 7500 |
| Breathing | 25000 | 1103 | 153.8 | 32.8 / 165.3 | 4 | 293.6 / 447.4 | 6 | 17500 |
| Breathing | 50000 | 995 | 259.0 | 47.8 / 275.1 | 15.5 | 50.1 / 189.9 | 30 | 24500 |
| Breathing | 100000 | 825 | 219.9 | 16.2 / 31.0 | — | — | — | — |
| Breathing | 250000 | 1439 | 574.3 | 16.3 / 31.1 | — | — | — | — |
| Breathing | 500000 | 1983 | 1200.0 | 16.7 / 171.8 | — | — | — | — |
| Swarm | 10000 | 147 | 14.6 | 17.9 / 32.8 | 52.5 | 16.8 / 39.0 | 26 | 10000 |
| Swarm | 25000 | 261 | 44.0 | 19.2 / 33.9 | 52 | 16.7 / 37.0 | 23 | 25000 |
| Swarm | 50000 | 338 | 98.5 | 26.4 / 44.9 | 32.5 | 26.9 / 55.6 | 34 | 24500 |
| Swarm | 100000 | 834 | 194.1 | 31.3 / 54.4 | — | — | — | — |
| Swarm | 250000 | 1415 | 639.4 | 60.1 / 140.8 | — | — | — | — |
| Swarm | 500000 | 2494 | 1201.7 | 123.3 / 321.6 | — | — | — | — |
| Morph | 10000 | 161 | 23.4 | 17.3 / 31.0 | 54.5 | 16.7 / 33.2 | 13 | 10000 |
| Morph | 25000 | 233 | 47.5 | 18.9 / 34.2 | 55.5 | 16.7 / 34.1 | 16 | 25000 |
| Morph | 50000 | 321 | 97.2 | 21.1 / 35.8 | 35 | 23.6 / 52.7 | 31 | 35000 |
| Morph | 100000 | 856 | 196.3 | 26.0 / 40.0 | — | — | — | — |
| Morph | 250000 | 1405 | 571.0 | 41.4 / 148.0 | — | — | — | — |
| Morph | 500000 | 2400 | 1183.0 | 58.1 / 238.0 | — | — | — | — |
| Scroll morph | 10000 | 310 | 42.0 | 33.9 / 52.3 | — | — | — | — |
| Scroll morph | 25000 | 381 | 98.5 | 33.9 / 52.1 | — | — | — | — |
| Scroll morph | 50000 | 838 | 167.4 | 37.9 / 75.8 | — | — | — | — |
| Scroll morph | 100000 | 844 | 320.4 | 71.8 / 148.3 | — | — | — | — |
| Scroll morph | 250000 | 1855 | 920.4 | 258.1 / 337.2 | — | — | — | — |
| Scroll morph | 500000 | 2383 | 1325.6 | 469.4 / 663.9 | — | — | — | — |

## Catalog

Effects in library order

Particle Formation, Reverse Formation, Assemble from Random Positions, Assemble from Center, Assemble from Edges, Magnetic Assembly, Explosion, Implosion, Radial Dispersion, Directional Dispersion, Fragmentation, Disintegration, Dust Dissolve, Gravity Collapse, Horizontal Wave, Vertical Wave, Radial Wave, Sine Deformation, Ripple, Breathing, Pulse, Twist, Vortex, Tornado, Orbital Rotation, Galaxy Rotation, Spiral Motion, Particle Swarm, Helical Motion, Flow Field, Floating Particles, Falling Particles, Rising Particles, Wind, Turbulence, Snow-like Motion, Rain-like Motion, Zero Gravity, Particle Size Pulse, Color Wave, Gradient Cycling, Opacity Reveal, Sequential Reveal, Sparkle.

| Preset | A | B | Clip | Interaction | Scroll |
|---|---|---|---|---|---|
| Cinematic Formation | knot | cube | Particle Formation | Off | No |
| Cinematic Explosion | sphere | cube | Explosion | Off | No |
| Dust Reconstruction | heart | cube | Dust Dissolve | Off | No |
| Particle Reveal | DOTIFY | cube | Sequential Reveal | Off | No |
| Gravity Collapse | cube | cube | Gravity Collapse | Off | No |
| Orbital Sculpture | sculpture | cube | Orbital Rotation | Off | No |
| Sphere to Cube | sphere | cube | Morph | Off | No |
| Cube to Torus | cube | torus | Morph | Off | No |
| Logo Transformation | Logo | galaxy | Morph | Off | No |
| Typography Morph | DOTIFY | heart | Morph | Off | No |
| Geometry Transformation | icosahedron | sphere | Morph | Off | No |
| Sculpture Reconstruction | sculpture | cube | Particle Formation | Off | No |
| Magnetic Cursor | sphere | cube | Floating Particles | Magnetic | No |
| Particle Repulsion | cube | cube | Breathing | Repel | No |
| Interactive Ripple | torus | cube | Radial Wave | Ripple | No |
| Touch Vortex | galaxy | cube | Galaxy Rotation | Vortex | No |
| Cursor Trail | heart | cube | Floating Particles | Follow | No |
| Interactive Swarm | knot | cube | Particle Swarm | Attract | No |
| Cosmic Drift | galaxy | cube | Zero Gravity | Off | No |
| Galaxy Motion | galaxy | cube | Galaxy Rotation | Off | No |
| Floating Dust | blob | cube | Floating Particles | Off | No |
| Digital Rain | DOTIFY | cube | Rain-like Motion | Off | No |
| Organic Breathing | heart | cube | Breathing | Off | No |
| Flowing Wave | waves | cube | Horizontal Wave | Off | No |
| Scroll Formation | sphere | cube | Particle Formation | Off | Yes |
| Scroll Explosion | cube | cube | Explosion | Off | Yes |
| Scroll Morphing | sphere | knot | Morph | Off | Yes |
| Scroll Orbital System | orbital | cube | Orbital Rotation | Off | Yes |
| Scroll Typography Reveal | DOTIFY | cube | Opacity Reveal | Off | Yes |
| Scroll Sculpture Reconstruction | sculpture | cube | Assemble from Random Positions | Off | Yes |
