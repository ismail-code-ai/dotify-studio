import { convert, type Settings } from '../engines/image'

import { prepare, type Preparation } from '../engines/preparation'

self.onmessage = ({
  data,
}: MessageEvent<{
  pixels: ImageData
  settings: Settings
  compact: boolean
  preparation: Preparation
  collectMarks?: boolean
}>) => {
  const source = prepare(data.pixels, data.preparation)
  const result = convert(
    source,
    data.settings,
    data.compact,
    (progress) => self.postMessage({ progress }),
    data.collectMarks,
  )
  const prepared = source === data.pixels ? undefined : source
  const transfer = [result.data.buffer]
  if (prepared) transfer.push(prepared.data.buffer)
  if (result.marks) transfer.push(result.marks.buffer)
  self.postMessage({ ...result, prepared }, { transfer })
}
