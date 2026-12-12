import { request } from './support'
export { request, supported } from './support'

import type { Options, Scene } from './scene'
export async function media(
  scene: Scene,
  o: Options,
  format: string,
  signal: AbortSignal,
  progress: (n: number) => void,
) {
  if (
    typeof OffscreenCanvas !== 'undefined' &&
    typeof OffscreenCanvas.prototype.convertToBlob === 'function' &&
    format !== 'GIF'
  ) {
    const worker = new Worker(new URL('./media.worker.ts', import.meta.url), { type: 'module' })
    try {
      return await request<Blob>(worker, { scene, o, format }, signal, [], progress)
    } finally {
      worker.terminate()
    }
  }
  const adapter = await import('./encode')
  return adapter.media(scene, o, format, signal, progress)
}
