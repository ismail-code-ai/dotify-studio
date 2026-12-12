import { defaultGeometry } from '../three/catalog'
import { procedural } from '../three/geometry'
import { sampleModel } from '../three/sampling'
import { samplingDefaults } from '../three/types'
import { match, fromPixels, type Points } from './match'
self.onmessage = ({ data }) => {
  try {
    const { count, seed, method } = data
    let correspondence = 0
    function source(input: string | Points | ImageData, offset: number) {
      const cloud =
        typeof input === 'string'
          ? sampleModel(procedural(defaultGeometry(input)), { ...samplingDefaults, count, seed })
          : input instanceof ImageData
            ? fromPixels(input)
            : input
      const started = performance.now()
      const result = match(cloud, count, method, seed + offset)
      correspondence += performance.now() - started
      return result
    }
    const a = source(data.a, 0),
      b = source(data.b, 1)
    self.postMessage(
      { a, b, correspondence },
      {
        transfer: [
          a.positions.buffer,
          a.colors.buffer,
          a.sizes.buffer,
          b.positions.buffer,
          b.colors.buffer,
          b.sizes.buffer,
        ],
      },
    )
  } catch (e) {
    self.postMessage({ error: String(e) })
  }
}
