import { convert, type Settings } from '../engines/image'

import { prepare, type Preparation } from '../engines/preparation'

self.onmessage = ({
  data,
}: MessageEvent<{ pixels: ImageData; settings: Settings; compact: boolean; preparation: Preparation }>) => {
  const source = prepare(data.pixels, data.preparation)
  const result = convert(source, data.settings, data.compact, (progress) => self.postMessage({ progress }))
  const prepared = source === data.pixels ? undefined : source
  self.postMessage(
    { ...result, prepared },
    { transfer: prepared ? [result.data.buffer, prepared.data.buffer] : [result.data.buffer] },
  )
}
