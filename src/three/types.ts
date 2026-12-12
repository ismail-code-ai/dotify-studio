export type GeometryPart = {
  name: string
  positions: Float32Array
  triangles: Uint32Array
  colors: Float32Array
}
export type Model = { name: string; bytes: number; parts: GeometryPart[]; bounds?: [number, number, number] }
export type Relief = {
  pixels: ImageData
  kind: 'Image displacement' | 'Image relief' | 'Extrusion' | 'Layered'
  depth: number
  thickness: number
  invert: boolean
  layers: number
  spacing: number
  front: number
  back: number
  edge: number
}
export type GeometryInput = { id: string; values: Record<string, number> }
export const methods = [
  'Uniform surface',
  'Random surface',
  'Stratified surface',
  'Vertices',
  'Edges',
  'Edge emphasis',
  'Volume',
  'Shell',
  'Radial',
] as const
export type Sampling = {
  method: (typeof methods)[number]
  count: number
  density: number
  seed: number
  randomness: number
  offset: number
  shell: number
  angle: number
}
export const samplingDefaults: Sampling = {
  method: 'Uniform surface',
  count: 50000,
  density: 100,
  seed: 91,
  randomness: 0,
  offset: 0,
  shell: 12,
  angle: 30,
}
export type Cloud = {
  positions: Float32Array
  colors: Float32Array
  normals: Float32Array
  sizes: Float32Array
  /** Index in each parallel array is the stable particle ID for this seed and source. */
  seed: number
  source: string
  method: Sampling['method']
  notice?: string
}
export const colorModes = [
  'Single color',
  'Original model colors',
  'Height gradient',
  'Depth gradient',
  'Radial gradient',
  'Distance from center',
  'Normal-based colors',
  'Seeded random palette',
] as const
export const marks3D = ['Circle', 'Square', 'Diamond', 'Ring', 'Soft glow', 'Cross'] as const
export type Appearance = {
  size: number
  variation: number
  opacity: number
  softness: number
  attenuation: number
  perspectiveSize: boolean
  shape: (typeof marks3D)[number]
  colorMode: (typeof colorModes)[number]
  first: string
  second: string
  background: string
  fade: number
  fog: number
  additive: boolean
  glow: number
}
export const appearanceDefaults: Appearance = {
  size: 2.6,
  variation: 35,
  opacity: 88,
  softness: 27,
  attenuation: 30,
  perspectiveSize: true,
  shape: 'Circle',
  colorMode: 'Height gradient',
  first: '#ff643d',
  second: '#ffebc4',
  background: '#111116',
  fade: 5,
  fog: 0,
  additive: false,
  glow: 0,
}
export type PreviewMode = 'Particles' | 'Original' | 'Wireframe' | 'Compare' | 'Transparent'
export type Quality = 'Auto' | 'Mobile Eco' | 'Mobile Balanced' | 'Desktop High' | 'Desktop Ultra'
export const limits = {
  'Mobile Eco': { count: 25000, dpr: 1 },
  'Mobile Balanced': { count: 60000, dpr: 1.35 },
  'Desktop High': { count: 250000, dpr: 1.75 },
  'Desktop Ultra': { count: 500000, dpr: 2 },
}
export const geometryLimits = {
  bytes: 12 * 1024 * 1024,
  vertices: 220000,
  triangles: 220000,
  parts: 64,
  decodedBytes: 48 * 1024 * 1024,
}
