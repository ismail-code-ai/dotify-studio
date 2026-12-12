import * as T from 'three'
export const cameraPresets = ['Front', 'Back', 'Left', 'Right', 'Top', 'Bottom', 'Isometric'] as const
export type CameraPreset = (typeof cameraPresets)[number]
const directions: Record<CameraPreset, [number, number, number]> = {
  Front: [0, 0, 1],
  Back: [0, 0, -1],
  Left: [-1, 0, 0],
  Right: [1, 0, 0],
  Top: [0, 1, 0.0001],
  Bottom: [0, -1, 0.0001],
  Isometric: [3, 2.15, 4],
}
export type Camera = T.PerspectiveCamera | T.OrthographicCamera
export function makeCamera(orthographic: boolean) {
  return orthographic
    ? new T.OrthographicCamera(-2, 2, 2, -2, 0.01, 100)
    : new T.PerspectiveCamera(40, 1, 0.01, 100)
}
export function aim(camera: Camera, preset: CameraPreset, distance: number, target: T.Vector3) {
  camera.position.fromArray(directions[preset]).normalize().multiplyScalar(distance).add(target)
  camera.lookAt(target)
}
export function resizeCamera(camera: Camera, ratio: number, compare = false) {
  if (camera instanceof T.PerspectiveCamera) {
    camera.aspect = ratio
    camera.fov = compare ? 62 : 40
  } else {
    const span = compare ? 2.95 : 1.8
    camera.left = -span * ratio
    camera.right = span * ratio
    camera.top = span
    camera.bottom = -span
  }
  camera.updateProjectionMatrix()
}
