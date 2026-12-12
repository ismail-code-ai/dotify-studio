export type SpatialPreset = {
  id: string
  name: string
  geometry: string
  first: string
  second: string
  relief?: 'type' | 'logo' | 'portrait' | 'arabic'
}
export const spatialPresets: SpatialPreset[] = [
  { id: 'chrome', name: 'Chrome Particle Sphere', geometry: 'sphere', first: '#5b7196', second: '#ecf4ff' },
  { id: 'planet', name: 'Digital Planet', geometry: 'blob', first: '#153c71', second: '#8edaf4' },
  { id: 'orange-torus', name: 'Orange Torus', geometry: 'torus', first: '#f13a1b', second: '#ffd089' },
  { id: 'galaxy', name: 'Spiral Galaxy', geometry: 'galaxy', first: '#ff624e', second: '#8f9aff' },
  { id: 'sculpture', name: 'Abstract Sculpture', geometry: 'sculpture', first: '#842ba6', second: '#ffa664' },
  { id: 'heart', name: 'Cosmic Heart', geometry: 'heart', first: '#ac2368', second: '#ffb9d5' },
  { id: 'dna', name: 'DNA Helix', geometry: 'double', first: '#5465de', second: '#a4f7e4' },
  { id: 'saturn', name: 'Saturn Rings', geometry: 'saturn', first: '#9f3827', second: '#ffd499' },
  { id: 'cube', name: 'Particle Cube', geometry: 'cube', first: '#2eb5ba', second: '#cef8dd' },
  { id: 'tunnel', name: 'Neon Tunnel', geometry: 'tunnel', first: '#5f32d1', second: '#d5a7ff' },
  { id: 'knot', name: 'Mathematical Knot', geometry: 'knot', first: '#c43e40', second: '#ffc979' },
  { id: 'wave', name: 'Digital Wave', geometry: 'waves', first: '#2e62a2', second: '#89f1e0' },
  { id: 'organic', name: 'Organic Cloud', geometry: 'blob', first: '#2b8460', second: '#e0f2ad' },
  { id: 'minimal', name: 'Minimal Geometry', geometry: 'icosahedron', first: '#39334e', second: '#e0d6ff' },
  {
    id: 'monochrome',
    name: 'Monochrome Point Cloud',
    geometry: 'fibonacci',
    first: '#a5a5b5',
    second: '#ffffff',
  },
  { id: 'rgb', name: 'RGB Sculpture', geometry: 'sculpture', first: '#ea4178', second: '#68d9ef' },
  {
    id: 'type',
    name: 'Extruded Typography',
    geometry: 'sphere',
    first: '#c46842',
    second: '#ffe9c9',
    relief: 'type',
  },
  {
    id: 'logo',
    name: 'Particle Logo Relief',
    geometry: 'sphere',
    first: '#9c5df1',
    second: '#dbedff',
    relief: 'logo',
  },
  {
    id: 'portrait',
    name: 'Image Depth Portrait',
    geometry: 'sphere',
    first: '#bd655a',
    second: '#f8e4c9',
    relief: 'portrait',
  },
  { id: 'orbital', name: 'Orbital Architecture', geometry: 'orbital', first: '#5350ad', second: '#aff0ff' },
  {
    id: 'arabic',
    name: 'Arabic Typography Relief',
    geometry: 'sphere',
    first: '#af443d',
    second: '#ffe6a0',
    relief: 'arabic',
  },
]
export const samples3D = [
  { id: 'arch', name: 'Gallery arch', file: 'arch.glb' },
  { id: 'vehicle', name: 'Concept vehicle', file: 'vehicle.obj' },
  { id: 'bust', name: 'Geometric bust', file: 'bust.ply' },
  { id: 'totem', name: 'Stacked sculpture', file: 'totem.stl' },
]
