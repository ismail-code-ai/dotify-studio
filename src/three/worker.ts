import type { GeometryInput, Model, Relief, Sampling } from './types'
import { procedural } from './geometry'
import { sampleModel, sampleRelief } from './sampling'
type Job =
  | { type: 'import'; buffer: ArrayBuffer; name: string }
  | { type: 'sample'; geometry?: GeometryInput; model?: Model; relief?: Relief; sampling: Sampling }
const host = self as unknown as {
  postMessage: (data: unknown, transfer?: Transferable[]) => void
  onmessage: ((e: MessageEvent<Job>) => void) | null
}
host.onmessage = async ({ data }) => {
  const start = performance.now()
  try {
    if (data.type === 'import') {
      const { importModel } = await import('./modelImport')
      const model = await importModel(data.buffer, data.name)
      host.postMessage(
        { model, elapsed: performance.now() - start },
        model.parts.flatMap((p) => [p.positions.buffer, p.colors.buffer, p.triangles.buffer]),
      )
    } else {
      const model = data.model ?? (data.geometry ? procedural(data.geometry) : undefined)
      const cloud = data.relief
        ? sampleRelief(data.relief, data.sampling)
        : sampleModel(model!, data.sampling)
      const copy = data.geometry && !data.model ? model : undefined
      host.postMessage({ cloud, model: copy, elapsed: performance.now() - start }, [
        cloud.positions.buffer,
        cloud.colors.buffer,
        cloud.normals.buffer,
        cloud.sizes.buffer,
        ...(copy?.parts ?? []).flatMap((p) => [p.positions.buffer, p.colors.buffer, p.triangles.buffer]),
      ])
    }
  } catch (error) {
    host.postMessage({
      error: error instanceof Error ? error.message : 'Unable to read model or generate particles.',
    })
  }
}
