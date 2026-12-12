import type { Project } from '../motion/model'
import type { Points } from '../motion/match'
import type { Appearance, Cloud } from '../three/types'
import type { Preset } from '../presets/procedural'
import type { View } from '../particles/render'
export type Input =
  | {
      kind: 'Planar'
      marks: Float32Array
      width: number
      height: number
      shape: string
      background: string
      transparent?: boolean
      metadata: unknown
    }
  | { kind: 'Procedural'; preset: Preset; view: Omit<View, 'scene' | 'pointerX' | 'pointerY'> }
  | {
      kind: 'Spatial'
      cloud: Cloud
      matrix: number[]
      aspect: number
      appearance: Appearance
      metadata: unknown
    }
  | { kind: 'Motion'; project: Project; time: number; a: Points; b: Points }
export type Scene = {
  version: 1
  kind: string
  shape: string
  background: string
  transparent?: boolean
  aspect: number
  time: number
  metadata?: unknown
  a: Points
  b?: Points
  alpha?: Float32Array
  normals?: Float32Array
  matrix?: number[]
  project?: Project
}
export const defaults = {
  width: 1080,
  height: 1080,
  scale: 1,
  fit: 'Fit',
  padding: 0,
  background: '#101010',
  second: '#443355',
  mode: 'Solid',
  quality: 0.92,
  precision: 4,
  group: false,
  shape: 'Source',
  time: 0,
  start: 0,
  end: 2,
  fps: 24,
  loops: 1,
  mbps: 8,
  palette: 256,
  dither: false,
  count: 10000,
  center: false,
  units: 1,
  axis: 'Y up',
  original: false,
  prefix: 'frame',
  digits: 6,
  first: 1,
  name: 'dotify-art',
  component: 'ParticleArt',
  selector: '#art',
  autoplay: true,
  responsive: true,
  fullscreen: false,
  dpr: 2,
  adaptive: false,
  interactive: true,
  scroll: false,
  controls: true,
  reduce: true,
  camera: false,
  yaw: 0,
  zoom: 1,
  loop: 'Timeline',
  distance: 1800,
  pin: true,
  scrub: 0,
}
export type Options = typeof defaults
