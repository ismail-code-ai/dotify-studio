import {
  defaultShape,
  defaultText,
  type GeneratedSource,
  type ShapeSource,
  type TextSource,
} from '../engines/studioSources'
import type { Settings } from '../engines/image'

type CreativePreset = { id: string; name: string; source: GeneratedSource; settings: Partial<Settings> }
function text(
  id: string,
  name: string,
  values: Partial<TextSource>,
  settings: Partial<Settings> = {},
): CreativePreset {
  return { id, name, source: { ...defaultText, ...values }, settings: { spacing: 6, size: 88, ...settings } }
}
function shape(
  id: string,
  name: string,
  values: Partial<ShapeSource>,
  settings: Partial<Settings> = {},
): CreativePreset {
  return { id, name, source: { ...defaultShape, ...values }, settings: { spacing: 6, size: 88, ...settings } }
}
export const creativePresets = [
  text('particle-wordmark', 'Particle Wordmark', { text: 'DOTIFY', spacing: 8, size: 200 }),
  text(
    'bold-dotted-type',
    'Bold Dotted Type',
    { text: 'BOLD\nTYPE', font: 'Bebas Neue', weight: 400, size: 286, lineHeight: 0.92 },
    { spacing: 10, size: 115 },
  ),
  text(
    'fine-typography',
    'Fine Typography',
    { text: 'Édition\nfrançaise', font: 'Playfair Display', weight: 500, size: 160 },
    { mode: 'Classic Halftone', spacing: 2 },
  ),
  text(
    'retro-digital-type',
    'Retro Digital Type',
    { text: 'SIGNAL / 01', font: 'Orbitron', weight: 700, size: 130 },
    { mode: 'Ordered Dithering', shape: 'Square', foreground: '#b6f49b', spacing: 5 },
  ),
  text(
    'orange-typography',
    'Orange Typography',
    { text: 'FORM\nIN MOTION', font: 'Inter', weight: 900, size: 175, rotation: -6 },
    { foreground: '#ff641e', mode: 'Stippling', randomness: 32 },
  ),
  text(
    'arabic-particle-art',
    'Arabic Particle Art',
    { text: 'فن النقاط', font: 'Cairo', weight: 800, size: 200, direction: 'rtl' },
    { foreground: '#ff9c6d', spacing: 3 },
  ),
  text(
    'arabic-outline',
    'Arabic Outline',
    {
      text: 'تصميم\nبالنقاط',
      font: 'Noto Sans Arabic',
      weight: 800,
      size: 182,
      lineHeight: 1.22,
      paint: 'outline',
      stroke: 9,
      direction: 'rtl',
    },
    { spacing: 3, foreground: '#9ae4d4' },
  ),
  text(
    'minimal-dot-logo',
    'Minimal Dot Logo',
    { text: 'D·S', font: 'Space Grotesk', weight: 700, size: 330 },
    { spacing: 9, size: 120 },
  ),
  shape(
    'orbital-ring',
    'Orbital Ring',
    { shape: 'Ring', inner: 76, width: 600, height: 540 },
    { foreground: '#b9a8ff' },
  ),
  shape(
    'digital-heart',
    'Digital Heart',
    { shape: 'Heart', width: 570, height: 565 },
    { mode: 'Pixel Dots', shape: 'Square', foreground: '#ff707f', spacing: 8 },
  ),
  shape(
    'geometric-halftone',
    'Geometric Halftone',
    { shape: 'Hexagon', sides: 6, rotation: 30 },
    { spacing: 8, shape: 'Circle' },
  ),
  shape(
    'abstract-wave',
    'Abstract Wave',
    { shape: 'Wave grid', width: 790, height: 460, frequency: 2, amplitude: 78, stroke: 18 },
    { foreground: '#ff9165' },
  ),
  shape(
    'spiral-galaxy',
    'Spiral Galaxy',
    { shape: 'Spiral galaxy pattern', width: 620, height: 620, turns: 3 },
    { foreground: '#a1b9ff', spacing: 3 },
  ),
  shape(
    'neon-geometry',
    'Neon Geometry',
    { shape: 'Cube outline', rotation: -12, stroke: 17 },
    { foreground: '#baf669', spacing: 3 },
  ),
  shape(
    'particle-flower',
    'Particle Flower',
    { shape: 'Flower', points: 7, width: 620, height: 620 },
    { mode: 'Stippling', foreground: '#eeb3fd', randomness: 34 },
  ),
  shape(
    'minimal-silhouette',
    'Minimal Silhouette',
    { shape: 'Crescent moon', width: 520, height: 520 },
    { foreground: '#ffe4a0', spacing: 5 },
  ),
] satisfies CreativePreset[]

export const findCreative = (id: string | null) => creativePresets.find((preset) => preset.id === id)
