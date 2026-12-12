type Parameter = readonly [label: string, initial: number, min: number, max: number, step: number]
const radius = ['Radius', 1, 0.35, 2, 0.05] as const
const width = ['Width', 1.8, 0.25, 3, 0.05] as const
const height = ['Height', 2, 0.25, 3, 0.05] as const
const depth = ['Depth', 1.6, 0.25, 3, 0.05] as const
const tube = ['Thickness', 0.34, 0.05, 0.7, 0.01] as const
const segments = ['Segments', 32, 8, 64, 1] as const
const turns = ['Turns', 3, 1, 9, 1] as const
const twist = ['Twist', 2, 1, 7, 1] as const
const amplitude = ['Amplitude', 0.35, 0.03, 1, 0.01] as const
const frequency = ['Frequency', 3, 1, 8, 1] as const
const seed = ['Shape seed', 12, 1, 9999, 1] as const

export const geometryCatalog: Record<
  string,
  { name: string; group: string; params: Record<string, Parameter> }
> = {
  sphere: { name: 'Sphere', group: 'Basic', params: { radius, segments } },
  cube: { name: 'Cube', group: 'Basic', params: { width, height, depth } },
  torus: { name: 'Torus', group: 'Basic', params: { radius, tube, segments } },
  cone: { name: 'Cone', group: 'Basic', params: { radius, height, segments } },
  cylinder: { name: 'Cylinder', group: 'Basic', params: { radius, height, segments } },
  pyramid: { name: 'Pyramid', group: 'Basic', params: { radius, height } },
  icosahedron: {
    name: 'Icosahedron',
    group: 'Basic',
    params: { radius, detail: ['Subdivision', 0, 0, 4, 1] },
  },
  octahedron: { name: 'Octahedron', group: 'Basic', params: { radius, detail: ['Subdivision', 0, 0, 4, 1] } },
  knot: { name: 'Torus knot', group: 'Mathematical', params: { radius, tube, segments, twist } },
  mobius: { name: 'Möbius strip', group: 'Mathematical', params: { radius, tube, segments } },
  helix: { name: 'Helix', group: 'Mathematical', params: { radius, height, turns, tube } },
  double: { name: 'Double helix', group: 'Mathematical', params: { radius, height, turns, tube } },
  fibonacci: { name: 'Fibonacci sphere', group: 'Mathematical', params: { radius, segments } },
  super: {
    name: 'Superellipsoid',
    group: 'Mathematical',
    params: { radius, detail: ['Exponent', 0.55, 0.2, 2, 0.05], segments },
  },
  waves: {
    name: 'Parametric wave surface',
    group: 'Mathematical',
    params: { width, depth, amplitude, frequency, segments },
  },
  spiral: {
    name: 'Three-dimensional spiral',
    group: 'Mathematical',
    params: { radius, height, turns, tube },
  },
  galaxy: { name: 'Spiral galaxy', group: 'Creative', params: { radius, turns, twist, tube, seed } },
  saturn: { name: 'Saturn-inspired planet', group: 'Creative', params: { radius, tube, segments } },
  orbital: { name: 'Orbital system', group: 'Creative', params: { radius, twist, tube } },
  heart: { name: 'Particle heart', group: 'Creative', params: { radius, tube, segments } },
  sculpture: { name: 'Abstract sculpture', group: 'Creative', params: { radius, twist, tube, turns } },
  ribbon: { name: 'Twisted ribbon', group: 'Creative', params: { width, height, twist, segments } },
  tunnel: {
    name: 'Particle tunnel',
    group: 'Creative',
    params: { radius, depth, turns, amplitude, segments },
  },
  blob: { name: 'Organic blob', group: 'Creative', params: { radius, amplitude, frequency, segments, seed } },
}
export function defaultGeometry(id: string) {
  const entry = geometryCatalog[id] ?? geometryCatalog.sphere!
  return {
    id: geometryCatalog[id] ? id : 'sphere',
    values: Object.fromEntries(Object.entries(entry.params).map(([key, field]) => [key, field[1]])),
  }
}
