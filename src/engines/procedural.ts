export const sceneIds = ['orbit', 'helix', 'wave'] as const
export type SceneId = (typeof sceneIds)[number]

export type Point = {
  x: number
  y: number
  z: number
  light: number
  grain: number
  kind: 'core' | 'surface' | 'dust' | 'accent'
}

export const maxParticles = 18000
const tau = Math.PI * 2
const goldenAngle = Math.PI * (3 - Math.sqrt(5))

export function isSceneId(value: string | null): value is SceneId {
  return sceneIds.some(id => id === value)
}

export function seededRandom(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6D2B79F5) >>> 0
    let value = Math.imul(state ^ (state >>> 15), state | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

export function generateScene(scene: SceneId, requestedCount: number, seed: number): Point[] {
  const count = Number.isFinite(requestedCount) ? Math.round(Math.min(maxParticles, Math.max(0, requestedCount))) : 0
  const random = seededRandom(seed)

  return Array.from({ length: count }, (_, index): Point => {
    const grain = random()
    const jitter = random()

    if (scene === 'helix') {
      const t = index / Math.max(1, count - 1)
      const angle = t * tau * 2.65
      const strand = index % 2 === 0 ? 1 : -1
      const bridge = index % 5 === 0
      const radius = bridge ? (grain - 0.5) * 0.92 : strand * 0.46 + (grain - 0.5) * 0.12
      return {
        x: (t - 0.5) * 2.65, y: Math.cos(angle) * radius + (jitter - 0.5) * 0.15,
        z: Math.sin(angle) * radius, light: bridge ? 0.23 : 0.49 + Math.sin(angle) * 0.27,
        grain, kind: !bridge && strand === 1 && t > 0.55 && t < 0.74 ? 'accent' : 'surface',
      }
    }

    if (scene === 'wave') {
      const x = grain * 2.65 - 1.325
      const z = jitter * 1.85 - 0.925
      const radius = Math.hypot(x + 0.2, z)
      const wave = Math.cos(radius * 8.5)
      return {
        x, y: wave * (0.34 - radius * 0.13) + (random() - 0.5) * 0.042,
        z, light: 0.19 + (wave + 1) * 0.31, grain,
        kind: radius > 0.66 && radius < 0.75 ? 'accent' : 'surface',
      }
    }

    const sphereCount = Math.round(count * 0.66)
    if (index < sphereCount) {
      const y = 1 - 2 * ((index + 0.5) / sphereCount)
      const ring = Math.sqrt(1 - y * y)
      const angle = goldenAngle * index + (jitter - 0.5) * 0.09
      const x = Math.cos(angle) * ring
      const z = Math.sin(angle) * ring
      const light = Math.max(0, -0.58 * x + 0.56 * y + 0.58 * z)
      const grainBand = Math.sin(y * 39 + Math.sin(x * 9 + z * 4) * 2.1)
      const radius = 0.68 + (grain - 0.5) * 0.024
      return { x: x * radius, y: y * radius, z: z * radius,
        light: 0.14 + light * 0.79 + grainBand * 0.085, grain, kind: 'core' }
    }

    if (index % 12 === 0) {
      return {
        x: (grain - 0.5) * 3.4, y: (jitter - 0.5) * 2.45, z: (random() - 0.5) * 1.7,
        light: 0.1 + random() * 0.31, grain, kind: 'dust',
      }
    }

    const angle = random() * tau
    const band = index % 7
    const spread = (grain + jitter - 1) * (band > 4 ? 0.12 : 0.18)
    const radius = 0.93 + band * 0.082 + spread
    const x = Math.cos(angle) * radius
    const z = Math.sin(angle) * radius
    return {
      x: x * 0.91, y: x * 0.41 + z * 0.32 + (random() - 0.5) * 0.072, z: z * 0.94,
      light: 0.23 + 0.36 * (Math.cos(angle + 0.71) ** 2) + grain * 0.26,
      grain, kind: band >= 4 && angle > 0.03 && angle < 1.68 ? 'accent' : 'surface',
    }
  })
}
