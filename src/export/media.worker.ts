import { media } from './encode'
self.onmessage = async ({ data: { scene, o, format } }) => {
  try {
    const result = await media(scene, o, format, new AbortController().signal, (progress) =>
      self.postMessage({ progress }),
    )
    self.postMessage({ result })
  } catch (e) {
    self.postMessage({ error: String(e) })
  }
}
