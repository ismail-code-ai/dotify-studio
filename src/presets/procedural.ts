import type { SceneId } from '../engines/procedural'

export type Preset = {
  id: SceneId
  name: string
  caption: string
  count: number
  seed: number
  tilt: number
}

export const presets: Preset[] = [
  { id: 'orbit', name: 'Orbital bloom', caption: 'A shaded core and a fractured ring system.', count: 13200, seed: 91, tilt: 0 },
  { id: 'helix', name: 'Double helix', caption: 'Two intertwined strands with a bright accent.', count: 6200, seed: 112, tilt: 18 },
  { id: 'wave', name: 'Standing wave', caption: 'Concentric ripples travel across a field of points.', count: 9400, seed: 42, tilt: 28 },
]

export const defaultPreset = presets[0]!
export function getPreset(id: SceneId) {
  return presets.find(preset => preset.id === id) ?? defaultPreset
}
