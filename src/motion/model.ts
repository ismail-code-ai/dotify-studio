export const effects = [
  'Particle Formation',
  'Reverse Formation',
  'Assemble from Random Positions',
  'Assemble from Center',
  'Assemble from Edges',
  'Magnetic Assembly',
  'Explosion',
  'Implosion',
  'Radial Dispersion',
  'Directional Dispersion',
  'Fragmentation',
  'Disintegration',
  'Dust Dissolve',
  'Gravity Collapse',
  'Horizontal Wave',
  'Vertical Wave',
  'Radial Wave',
  'Sine Deformation',
  'Ripple',
  'Breathing',
  'Pulse',
  'Twist',
  'Vortex',
  'Tornado',
  'Orbital Rotation',
  'Galaxy Rotation',
  'Spiral Motion',
  'Particle Swarm',
  'Helical Motion',
  'Flow Field',
  'Floating Particles',
  'Falling Particles',
  'Rising Particles',
  'Wind',
  'Turbulence',
  'Snow-like Motion',
  'Rain-like Motion',
  'Zero Gravity',
  'Particle Size Pulse',
  'Color Wave',
  'Gradient Cycling',
  'Opacity Reveal',
  'Sequential Reveal',
  'Sparkle',
]
export const recipes = [
  'Cinematic Formation',
  'Cinematic Explosion',
  'Dust Reconstruction',
  'Particle Reveal',
  'Gravity Collapse',
  'Orbital Sculpture',
  'Sphere to Cube',
  'Cube to Torus',
  'Logo Transformation',
  'Typography Morph',
  'Geometry Transformation',
  'Sculpture Reconstruction',
  'Magnetic Cursor',
  'Particle Repulsion',
  'Interactive Ripple',
  'Touch Vortex',
  'Cursor Trail',
  'Interactive Swarm',
  'Cosmic Drift',
  'Galaxy Motion',
  'Floating Dust',
  'Digital Rain',
  'Organic Breathing',
  'Flowing Wave',
  'Scroll Formation',
  'Scroll Explosion',
  'Scroll Morphing',
  'Scroll Orbital System',
  'Scroll Typography Reveal',
  'Scroll Sculpture Reconstruction',
]
export const channels = [
  'Intensity',
  'Position X',
  'Position Y',
  'Position Z',
  'Rotation X',
  'Rotation Y',
  'Rotation Z',
  'Scale',
  'Size',
  'Opacity',
  'Color',
  'Morph',
  'Camera X',
  'Camera Y',
  'Camera Z',
  'Target X',
  'Target Y',
  'Target Z',
  'Zoom',
  'Orbit',
  'Roll',
]
export const curves = [
  'Linear',
  'Ease In',
  'Ease Out',
  'Ease In Out',
  'Sine',
  'Quad',
  'Cubic',
  'Quart',
  'Quint',
  'Expo',
  'Circ',
  'Back',
  'Elastic',
  'Bounce',
  'Smoothstep',
  'Custom Bézier',
]
export type Key = { at: number; value: number; ease: string }
export function track(effect: string) {
  return { effect, start: 0, end: 6, on: true, strength: 1, cycles: 1, keys: {} as Record<string, Key[]> }
}
export type Track = ReturnType<typeof track>
export const interactions = [
  'Off',
  'Attract',
  'Repel',
  'Follow',
  'Magnetic',
  'Ripple',
  'Vortex',
  'Displace',
  'Scatter',
  'Deform',
  'Impulse',
]
export function recipe(index: number) {
  const sources = [
    'knot',
    'sphere',
    'heart',
    'DOTIFY',
    'cube',
    'sculpture',
    'sphere',
    'cube',
    'Logo',
    'DOTIFY',
    'icosahedron',
    'sculpture',
    'sphere',
    'cube',
    'torus',
    'galaxy',
    'heart',
    'knot',
    'galaxy',
    'galaxy',
    'blob',
    'DOTIFY',
    'heart',
    'waves',
    'sphere',
    'cube',
    'sphere',
    'orbital',
    'DOTIFY',
    'sculpture',
  ]
  const effect = [
    0, 6, 12, 42, 13, 24, 44, 44, 44, 44, 44, 0, 30, 19, 16, 25, 30, 27, 37, 25, 30, 36, 19, 14, 0, 6, 44, 24,
    41, 2,
  ][index]!
  const first = track(effects[effect] ?? 'Morph')
  const pair = (a: number, b: number) => [
    { at: 0, value: a, ease: 'Smoothstep' },
    { at: 6, value: b, ease: 'Linear' },
  ]
  first.keys.Size = pair(1, 1.2)
  if ([6, 7, 10, 26].includes(index)) first.keys.Orbit = pair(12, 38)
  if (index === 2) {
    first.keys.Intensity = pair(2, 0)
    first.keys.Opacity = pair(0.05, 1)
  }
  if ([5, 11, 27, 29].includes(index)) first.keys.Orbit = pair(-65, 55)
  if (index === 11) first.keys.Zoom = pair(0.55, 1.2)
  return {
    version: 1,
    name: recipes[index]!,
    a: sources[index]!,
    b:
      (
        { 6: 'cube', 7: 'torus', 8: 'galaxy', 9: 'heart', 10: 'sphere', 26: 'knot' } as Record<number, string>
      )[index] ?? 'cube',
    seed: 77 + index,
    count: 25000,
    match: 'Spatial',
    path: 'Straight',
    scatter: 0.08,
    stagger: 0.16,
    colorMix: true,
    sizeMix: true,
    depth: true,
    duration: 6,
    fps: 60,
    speed: 1,
    loop: 'Ping-pong',
    repeat: 3,
    from: 0,
    to: 6,
    snap: true,
    bezier: [0.25, 0.1, 0.25, 1],
    ease: 'Linear',
    tracks: [first],
    projection: 'Perspective',
    tint: ['#ff773d', '#74c7ff', '#ffb75d', '#bfaaff'][index % 4]!,
    size: 2.15,
    pointer: {
      mode: interactions[[4, 2, 5, 6, 3, 1][index - 12] ?? 0]!,
      radius: 0.45,
      force: 0.6,
      falloff: 2,
      recovery: 4,
      damping: 5,
      direction: 0,
      intensity: 1,
    },
    scroll: {
      enabled: index >= 24,
      distance: 1800,
      start: 0,
      end: 100,
      smooth: 0,
      pin: true,
      offset: 0,
      reverse: false,
      steps: 0,
      horizontal: false,
    },
  }
}
export type Project = ReturnType<typeof recipe>
export const clamp = (n: number, min = 0, max = 1) => Math.max(min, Math.min(max, n))
export function ease(name: string, x: number, b: number[]): number {
  if (x <= 0 || x >= 1) return clamp(x)
  switch (name) {
    case 'Ease In':
      return x ** 3
    case 'Ease Out':
      return 1 - (1 - x) ** 3
    case 'Ease In Out':
      return x < 0.5 ? 4 * x ** 3 : 1 - 4 * (1 - x) ** 3
    case 'Sine':
      return (1 - Math.cos(Math.PI * x)) / 2
    case 'Quad':
    case 'Cubic':
    case 'Quart':
    case 'Quint':
      return x ** (curves.indexOf(name) - 3)
    case 'Expo':
      return 2 ** (10 * x - 10)
    case 'Circ':
      return 1 - Math.sqrt(1 - x * x)
    case 'Back':
      return 1 + 2.70158 * (x - 1) ** 3 + 1.70158 * (x - 1) ** 2
    case 'Elastic':
      return 1 - 2 ** (-10 * x) * Math.cos(18 * x)
    case 'Bounce':
      return 1 - Math.abs(Math.cos(x * 11)) * (1 - x) ** 2
    case 'Smoothstep':
      return x * x * (3 - 2 * x)
    case 'Custom Bézier': {
      const cubic = (t: number, i: number) => 3 * t * (1 - t) * ((1 - t) * b[i]! + t * b[i + 2]!) + t ** 3
      let lo = 0,
        hi = 1
      for (let i = 0; i < 20; i++) {
        const mid = (lo + hi) / 2
        if (cubic(mid, 0) < x) lo = mid
        else hi = mid
      }
      return cubic(lo, 1)
    }
    default:
      return x
  }
}
export function keyed(keys: Key[], time: number, channel: string, b: number[]) {
  const i = keys.findIndex((k) => k.at >= time)
  if (i < 1) return keys[i < 0 ? keys.length - 1 : 0]!.value
  const a = keys[i - 1]!,
    z = keys[i]!,
    t = ease(a.ease, (time - a.at) / (z.at - a.at), b)
  if (channel === 'Color')
    return [0, 8, 16].reduce(
      (sum, n) =>
        sum + (Math.round(clamp(((a.value >> n) & 255) * (1 - t) + ((z.value >> n) & 255) * t, 0, 255)) << n),
      0,
    )
  const d = z.value - a.value
  return (
    a.value + t * (channel.startsWith('Rotation') || channel === 'Roll' ? (((d % 360) + 540) % 360) - 180 : d)
  )
}
export function evaluate(p: Project, time: number) {
  const values: Record<string, number> = {
    Scale: 1,
    Size: p.size,
    Opacity: 1,
    Zoom: 1,
    'Camera Z': 4,
    Color: parseInt(p.tint.slice(1), 16),
  }
  const layers = []
  for (const track of p.tracks) {
    if (!track.on || time < track.start || time > track.end) continue
    const t = ease(p.ease, (time - track.start) / (track.end - track.start), p.bezier)
    let power = track.strength
    for (const [name, keys] of Object.entries(track.keys))
      if (keys.length) {
        const v = keyed(keys, time, name, p.bezier)
        if (name === 'Intensity') power *= v
        else values[name] = name === 'Size' ? v * p.size : v
      }
    if (track.effect === 'Morph') values.Morph = track.keys.Morph?.length ? values.Morph! : t * power
    else layers.push({ id: effects.indexOf(track.effect), t, phase: t * Math.PI * 2 * track.cycles, power })
  }
  return { values, layers }
}
export function advance(p: Project, time: number, delta: number, remaining: number) {
  const [a, b] = p.loop === 'Region' ? [p.from, p.to] : [0, p.duration]
  let next = time + delta,
    flip = false,
    done = false
  if (next > b || next < a) {
    if (p.loop === 'Once' || (p.loop === 'Repeat' && --remaining <= 0)) {
      done = true
      next = clamp(next, a, b)
    } else if (p.loop === 'Ping-pong') {
      flip = true
      next = next > b ? 2 * b - next : 2 * a - next
    } else next = a + ((((next - a) % (b - a)) + (b - a)) % (b - a))
  }
  return { next: clamp(next, a, b), flip, done, remaining }
}
