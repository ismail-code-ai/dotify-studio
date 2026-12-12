import { convert, type Settings } from '../engines/image'

self.onmessage = ({ data }: MessageEvent<{ pixels: ImageData; settings: Settings; compact: boolean }>) => {
  const result = convert(data.pixels, data.settings, data.compact, (progress) =>
    self.postMessage({ progress }),
  )
  self.postMessage(result, { transfer: [result.data.buffer] })
}
