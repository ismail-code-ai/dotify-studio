import * as T from 'three'
import { geometryPart, normalize } from './geometry'
import { geometryLimits, type GeometryPart, type Model } from './types'
import { validateGltf, validateObj, validatePly, validateStl } from './modelValidation'

export function fromObject(root: T.Object3D, name: string, bytes: number): Model {
  root.updateMatrixWorld(true)
  const parts: GeometryPart[] = []
  const disposed = new Set<T.BufferGeometry>()
  const materials = new Set<T.Material>()
  try {
    root.traverse((object) => {
      if (!(object instanceof T.Mesh) && !(object instanceof T.Points) && !(object instanceof T.Line)) return
      const geometry = object.geometry as T.BufferGeometry
      disposed.add(geometry)
      const list = Array.isArray(object.material) ? object.material : [object.material]
      list.forEach((material) => materials.add(material))
    })
    root.traverse((object) => {
      if (!(object instanceof T.Mesh) && !(object instanceof T.Points)) return
      if (object instanceof T.InstancedMesh || object instanceof T.SkinnedMesh)
        throw Error('Use flattened static meshes.')
      const geometry = object.geometry as T.BufferGeometry
      const position = geometry.getAttribute('position')
      if (!position?.count) return
      if (position.count > geometryLimits.vertices || parts.length >= geometryLimits.parts)
        throw Error('Model exceeds the mesh or vertex limit.')
      const material = Array.isArray(object.material) ? object.material[0] : object.material
      const tint =
        material && 'color' in material && material.color instanceof T.Color
          ? material.color
          : new T.Color('#f2bd99')
      const part = geometryPart(geometry, object.name || 'Mesh ' + (parts.length + 1), '#ffffff')
      const world = new T.Vector3()
      for (let i = 0; i < part.positions.length; i += 3) {
        world.fromArray(part.positions, i).applyMatrix4(object.matrixWorld).toArray(part.positions, i)
        part.colors[i] = part.colors[i]! * tint.r
        part.colors[i + 1] = part.colors[i + 1]! * tint.g
        part.colors[i + 2] = part.colors[i + 2]! * tint.b
      }
      if (object instanceof T.Points) part.triangles = new Uint32Array()
      else if (object.matrixWorld.determinant() < 0)
        for (let i = 0; i < part.triangles.length; i += 3) {
          const previous = part.triangles[i + 1]!
          part.triangles[i + 1] = part.triangles[i + 2]!
          part.triangles[i + 2] = previous
        }
      parts.push(part)
    })
    return normalize({ name, bytes, parts })
  } finally {
    disposed.forEach((geometry) => geometry.dispose())
    materials.forEach((material) => material.dispose())
  }
}
export async function importModel(buffer: ArrayBuffer, name: string) {
  if (!buffer.byteLength || buffer.byteLength > geometryLimits.bytes)
    throw Error('Choose a nonempty model up to 12 MiB.')
  const ext = name.split('.').at(-1)?.toLowerCase()
  const manager = new T.LoadingManager().setURLModifier((url) => {
    if (!url.startsWith('data:application/')) throw Error('External model dependencies are blocked.')
    return url
  })
  if (ext === 'glb' || ext === 'gltf') {
    const data = validateGltf(buffer, ext === 'glb')
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js')
    const result = await new GLTFLoader(manager).parseAsync(data, '')
    return fromObject(result.scene, name, buffer.byteLength)
  }
  if (ext === 'obj') {
    const source = validateObj(buffer)
    const { OBJLoader } = await import('three/addons/loaders/OBJLoader.js')
    return fromObject(new OBJLoader(manager).parse(source), name, buffer.byteLength)
  }
  let geometry: T.BufferGeometry
  if (ext === 'stl') {
    validateStl(buffer)
    const { STLLoader } = await import('three/addons/loaders/STLLoader.js')
    geometry = new STLLoader(manager).parse(buffer)
  } else if (ext === 'ply') {
    validatePly(buffer)
    const { PLYLoader } = await import('three/addons/loaders/PLYLoader.js')
    geometry = new PLYLoader(manager).parse(buffer)
  } else throw Error('Choose GLB, self-contained glTF, OBJ, STL or PLY.')
  const color = geometry.hasAttribute('color') ? '#ffffff' : '#f1bd96'
  const object =
    ext === 'ply' && !geometry.index
      ? new T.Points(geometry, new T.PointsMaterial({ color }))
      : new T.Mesh(geometry, new T.MeshBasicMaterial({ color }))
  return fromObject(object, name, buffer.byteLength)
}
