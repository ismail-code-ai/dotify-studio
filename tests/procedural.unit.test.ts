import { describe, expect, it } from 'vitest'
import { generateScene, isSceneId, maxParticles, sceneIds, seededRandom } from '../src/engines/procedural'
import { projectPoint } from '../src/particles/render'
import { getPreset } from '../src/presets/procedural'

describe('procedural sources', () => {
  it('reproduces each scene for a given seed and changes it for a different seed', () => {
    for (const scene of sceneIds) {
      const points = generateScene(scene, 60, 125)
      expect(points).toEqual(generateScene(scene, 60, 125))
      expect(points).not.toEqual(generateScene(scene, 60, 126))
      expect(points).toHaveLength(60)
      expect(points.every(point => [point.x, point.y, point.z, point.light, point.grain].every(Number.isFinite))).toBe(true)
    }
  })

  it('validates scene IDs and provides matching presets', () => {
    expect(isSceneId(null)).toBe(false)
    expect(isSceneId('unknown')).toBe(false)
    for (const scene of sceneIds) {
      expect(isSceneId(scene)).toBe(true)
      expect(getPreset(scene).id).toBe(scene)
    }
  })

  it('bounds invalid and excessive counts', () => {
    expect(generateScene('orbit', -1, 1)).toEqual([])
    expect(generateScene('orbit', NaN, 1)).toEqual([])
    expect(generateScene('orbit', maxParticles * 4, 1)).toHaveLength(maxParticles)
  })

  it('returns normalized random values even at the maximum seed', () => {
    const random = seededRandom(4294967295)
    for (let index = 0; index < 100; index++) {
      const value = random()
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
    }
  })

  it('rotates a point around its axes without changing its length', () => {
    const point = { x: 1, y: 0, z: 0, light: 1, grain: 0, kind: 'surface' } as const
    expect(projectPoint(point, 0, 0)).toEqual({ x: 1, y: 0, z: 0 })
    const rotated = projectPoint(point, Math.PI / 2, Math.PI / 2)
    expect(rotated.x).toBeCloseTo(0)
    expect(rotated.y).toBeCloseTo(1)
    expect(rotated.z).toBeCloseTo(0)
  })
})
