import { readFileSync } from 'node:fs'
import { BoxGeometry, Group, Mesh, MeshBasicMaterial } from 'three'
import { describe, expect, it, vi } from 'vitest'
import { defaultGeometry, geometryCatalog } from '../src/three/catalog'
import { normalize, procedural } from '../src/three/geometry'
import { fromObject, importModel } from '../src/three/modelImport'
import { sampleModel, sampleRelief } from '../src/three/sampling'
import { geometryLimits, samplingDefaults, type Model } from '../src/three/types'

const settings = { ...samplingDefaults, count: 1200 }
const asset = (name: string) =>
  Uint8Array.from(readFileSync(new URL('../public/models/' + name, import.meta.url))).buffer
const encode = (input: string) => new TextEncoder().encode(input).buffer as ArrayBuffer

describe('spatial sources', () => {
  it('generates all 24 bounded native 3D sources', () => {
    expect(Object.keys(geometryCatalog)).toHaveLength(24)
    for (const id of Object.keys(geometryCatalog)) {
      const source = procedural(defaultGeometry(id))
      const cloud = sampleModel(source, settings)
      expect(cloud.sizes, id).toHaveLength(settings.count)
      expect(cloud.positions.every(Number.isFinite), id).toBe(true)
      expect(
        Math.max(...cloud.positions.filter((_, i) => i % 3 === 2)) -
          Math.min(...cloud.positions.filter((_, i) => i % 3 === 2)),
        id,
      ).toBeGreaterThan(0.1)
    }
  })

  it('uses real radius changes and samples a deterministic distribution', () => {
    const original = defaultGeometry('sphere')
    const sphere = procedural(original)
    const first = sampleModel(sphere, settings)
    expect(sampleModel(sphere, settings).positions).toEqual(first.positions)
    expect(sampleModel(sphere, { ...settings, seed: 4 }).positions).not.toEqual(first.positions)
    const large = sampleModel(
      procedural({ ...original, values: { ...original.values, radius: 2 } }),
      settings,
    )
    expect(Math.max(...large.positions)).toBeGreaterThan(Math.max(...first.positions) * 1.65)
  })

  it('weights surface selection by area and restricts volume to closed geometry', () => {
    const open: Model = {
      name: 'Two triangles',
      bytes: 0,
      parts: [
        {
          name: 'Islands',
          positions: Float32Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 4, 0, 0, 7, 0, 0, 4, 3, 0),
          triangles: Uint32Array.of(0, 1, 2, 3, 4, 5),
          colors: new Float32Array(18).fill(1),
        },
      ],
    }
    const sampled = sampleModel(open, { ...settings, method: 'Volume' })
    expect(sampled.notice).toMatch(/closed/)
    expect(sampled.positions.filter((x, i) => i % 3 === 0 && x >= 4).length / settings.count).toBeCloseTo(
      0.9,
      2,
    )
    const cube = sampleModel(procedural(defaultGeometry('cube')), { ...settings, method: 'Volume' })
    expect(cube.notice).toBeUndefined()
    expect(cube.method).toBe('Volume')
    expect(cube.positions.some((x, i) => i % 3 === 0 && Math.abs(x) < 0.1)).toBe(true)
  })

  it('normalizes nested transforms and disposes temporary resources', () => {
    const root = new Group()
    const parent = new Group()
    const mesh = new Mesh(new BoxGeometry(1, 2, 1), new MeshBasicMaterial())
    const disposal = vi.spyOn(mesh.geometry, 'dispose')
    parent.position.x = 3
    parent.rotation.z = Math.PI / 2
    parent.scale.y = 2
    root.add(parent)
    parent.add(mesh)
    const part = fromObject(root, 'Transformed', 32).parts[0]!
    expect(Math.max(...part.positions.filter((_, i) => i % 3 === 0))).toBeCloseTo(1.275)
    expect(Math.max(...part.positions.filter((_, i) => i % 3 === 1))).toBeCloseTo(0.31875)
    expect(disposal).toHaveBeenCalledOnce()
    part.positions[0] = Infinity
    expect(() => normalize({ name: 'Invalid', bytes: 0, parts: [part] })).toThrow()
  })

  it('builds chromatic depth with transparent pixels excluded', () => {
    const pixels = {
      width: 2,
      height: 2,
      data: Uint8ClampedArray.of(255, 0, 0, 255, 0, 0, 0, 0, 255, 0, 0, 255, 255, 255, 255, 255),
    } as ImageData
    const relief = sampleRelief(
      {
        pixels,
        kind: 'Extrusion',
        depth: 80,
        thickness: 45,
        invert: false,
        layers: 5,
        spacing: 10,
        front: 80,
        back: 60,
        edge: 15,
      },
      settings,
    )
    expect(Math.max(...relief.positions.filter((_, i) => i % 3 === 2))).toBeGreaterThan(0)
    expect(Math.min(...relief.positions.filter((_, i) => i % 3 === 2))).toBeLessThan(0)
    expect(relief.colors.filter((_, i) => i % 3 === 0).every((x) => x === 1)).toBe(true)
  })
})

describe('local spatial model imports', () => {
  it.each(['arch.glb', 'arch.gltf', 'vehicle.obj', 'totem.stl', 'bust.ply'])('reads %s', async (name) => {
    vi.stubGlobal('ProgressEvent', class extends Event {})
    try {
      const model = await importModel(asset(name), name)
      expect(model.parts[0]!.positions.length).toBeGreaterThan(15)
      expect(model.parts.some((part) => part.triangles.length > 0)).toBe(name !== 'bust.ply')
      const positions = model.parts.flatMap((p) => Array.from(p.positions))
      expect(Math.max(...positions)).toBeCloseTo(1.275)
      expect(Math.min(...positions)).toBeCloseTo(-1.275)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('rejects remote, unsupported, malformed and over-budget inputs', async () => {
    const gltf = JSON.parse(new TextDecoder().decode(asset('arch.gltf')))
    gltf.buffers[0].uri = 'https://example.test/unapproved.bin'
    await expect(importModel(encode(JSON.stringify(gltf)), 'external.gltf')).rejects.toThrow(
      /external|embedded/i,
    )
    await expect(importModel(encode('not geom'), 'bad.glb')).rejects.toThrow()
    await expect(
      importModel(encode('ply\nformat ascii 1.0\nelement vertex 990000\nend_header\n'), 'big.ply'),
    ).rejects.toThrow()
    await expect(importModel(encode('v 0 1 Infinity\nf 1 1 1'), 'bad.obj')).rejects.toThrow()
    await expect(importModel(new ArrayBuffer(geometryLimits.bytes + 1), 'big.obj')).rejects.toThrow(/12 MiB/)
  })
})
