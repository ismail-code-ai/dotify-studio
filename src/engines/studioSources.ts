import type { StudioFont } from './studioFonts'

export const shapes = {
  Geometry: [
    'Circle',
    'Square',
    'Rectangle',
    'Triangle',
    'Pentagon',
    'Hexagon',
    'Octagon',
    'Diamond',
    'Star',
    'Ring',
  ],
  Creative: [
    'Heart',
    'Crescent moon',
    'Infinity symbol',
    'Spiral',
    'Wave',
    'Flower',
    'Cross',
    'Arrow',
    'Abstract blob',
    'Cube outline',
    'Sphere silhouette',
  ],
  Patterns: [
    'Dot grid',
    'Radial pattern',
    'Concentric circles',
    'Spiral galaxy pattern',
    'Wave grid',
    'Checkerboard',
    'Noise field',
  ],
} as const

export type Shape = (typeof shapes)[keyof typeof shapes][number]
export type TextSource = {
  kind: 'text'
  text: string
  font: StudioFont
  weight: number
  size: number
  spacing: number
  lineHeight: number
  direction: 'auto' | 'ltr' | 'rtl'
  align: 'start' | 'center' | 'end'
  rotation: number
  x: number
  y: number
  padding: number
  paint: 'fill' | 'outline'
  stroke: number
}
export type ShapeSource = {
  kind: 'shape'
  shape: Shape
  width: number
  height: number
  scale: number
  rotation: number
  x: number
  y: number
  locked: boolean
  radius: number
  sides: number
  points: number
  inner: number
  stroke: number
  paint: 'fill' | 'outline'
  frequency: number
  amplitude: number
  turns: number
}
export type GeneratedSource = TextSource | ShapeSource

export const defaultText: TextSource = {
  kind: 'text',
  text: 'DOTIFY',
  font: 'Space Grotesk',
  weight: 700,
  size: 172,
  spacing: 0,
  lineHeight: 1.15,
  direction: 'auto',
  align: 'center',
  rotation: 0,
  x: 0,
  y: 0,
  padding: 48,
  paint: 'fill',
  stroke: 6,
}
export const defaultShape: ShapeSource = {
  kind: 'shape',
  shape: 'Circle',
  width: 520,
  height: 520,
  scale: 100,
  rotation: 0,
  x: 0,
  y: 0,
  locked: true,
  radius: 32,
  sides: 6,
  points: 5,
  inner: 55,
  stroke: 12,
  paint: 'fill',
  frequency: 3,
  amplitude: 65,
  turns: 4,
}
export const textLimit = 360
export const lineLimit = 8

export function validateText(input: string) {
  if (Array.from(input).length > textLimit || input.split(/\r\n?|\n/).length > lineLimit)
    throw new Error(`Use up to ${textLimit} characters and ${lineLimit} lines.`)
}

export function textDirection(line: string, direction: TextSource['direction']): 'ltr' | 'rtl' {
  if (direction !== 'auto') return direction
  // Resolve the paragraph direction from its first letter. Canvas handles the Unicode bidi runs.
  const strong = line.match(/\p{Letter}|[\u200e\u200f\u061c]/u)?.[0]
  return strong && /[\p{Script=Arabic}\p{Script=Hebrew}\u200f\u061c]/u.test(strong) ? 'rtl' : 'ltr'
}

export const strokeShapes: readonly Shape[] = [
  'Infinity symbol',
  'Spiral',
  'Wave',
  'Cube outline',
  'Concentric circles',
  'Wave grid',
]
export const waveShapes: readonly Shape[] = ['Wave', 'Wave grid']
export const spiralShapes: readonly Shape[] = ['Spiral', 'Spiral galaxy pattern']
export const polygonSides: Partial<Record<Shape, number>> = {
  Triangle: 3,
  Pentagon: 5,
  Hexagon: 6,
  Octagon: 8,
}
