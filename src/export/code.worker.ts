import { generate } from './developer'
import { strToU8, zipSync } from 'fflate'
self.onmessage = ({ data: { scene, o, format } }) => {
  try {
    self.postMessage({ progress: 0.2 })
    const pkg = generate(scene, o, format)
    self.postMessage({ progress: 0.7 })
    const blob =
      format === 'HTML'
        ? new Blob([pkg.files['index.html']!], { type: 'text/html' })
        : new Blob(
            [
              zipSync(
                Object.fromEntries(Object.entries(pkg.files).map(([name, text]) => [name, strToU8(text)])),
                { level: 0 },
              ) as Uint8Array<ArrayBuffer>,
            ],
            { type: 'application/zip' },
          )
    self.postMessage({ result: { pkg, blob } })
  } catch (e) {
    self.postMessage({ error: String(e) })
  }
}
