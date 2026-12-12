import { draw, type Surface } from './render'
import { supported, request } from './support'
import type { Options, Scene } from './scene'
export function encode(canvas: Surface, format: string, quality: number) {
  const type = 'image/' + format.toLowerCase()
  if ('convertToBlob' in canvas)
    return canvas.convertToBlob({ type, quality }).then((blob) => {
      if (blob.type !== type) throw Error('Encoding unavailable. Try PNG.')
      return blob
    })
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob?.type === type ? resolve(blob) : reject(Error(format + ' unavailable here. Try PNG.'))),
      type,
      quality,
    ),
  )
}
async function video(format: string, o: Options) {
  const config = await supported(format, o)
  if (!config) throw Error('Encoder unavailable. Choose a different resolution or PNG sequence.')
  const { width, height, fps: frameRate } = o
  const mux = await (async () => {
    if (format === 'WebM') {
      const { Muxer, ArrayBufferTarget } = await import('webm-muxer')
      return new Muxer({
        target: new ArrayBufferTarget(),
        video: { codec: 'V_VP8', width, height, frameRate },
      })
    }
    const { Muxer, ArrayBufferTarget } = await import('mp4-muxer')
    return new Muxer({
      target: new ArrayBufferTarget(),
      video: { codec: 'avc', width, height, frameRate },
      fastStart: 'in-memory',
    })
  })()
  let error: unknown,
    received = 0
  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      try {
        mux.addVideoChunk(chunk, meta)
        received++
      } catch (e) {
        error = e
      }
    },
    error: (e) => {
      error = e
    },
  })
  try {
    encoder.configure(config)
  } catch (e) {
    encoder.close()
    throw e
  }
  return {
    async push(canvas: Surface, i: number) {
      const timestamp = Math.round((i * 1e6) / frameRate)
      const frame = new VideoFrame(canvas, {
        timestamp,
        duration: Math.round(((i + 1) * 1e6) / frameRate) - timestamp,
      })
      try {
        encoder.encode(frame, { keyFrame: i % (frameRate * 2) === 0 })
      } finally {
        frame.close()
      }
      if (encoder.encodeQueueSize >= 4) await encoder.flush()
      if (error) throw error
    },
    async finish(n: number) {
      await encoder.flush()
      if (error) throw error
      if (received !== n) throw Error('Encoder returned an incomplete stream.')
      mux.finalize()
      // webm-muxer 5 writes the last frame start as Segment/Info/Duration.
      // Include its display interval in this millisecond, float64 EBML field.
      if (format === 'WebM') {
        const view = new DataView(mux.target.buffer)
        for (let i = 0; i < Math.min(view.byteLength - 10, 512); i++) {
          if (view.getUint16(i) === 0x4489 && view.getUint8(i + 2) === 0x88) {
            view.setFloat64(i + 3, (1000 * n) / frameRate)
            break
          }
        }
      }
      return new Blob([mux.target.buffer], { type: 'video/' + format.toLowerCase() })
    },
    dispose() {
      if (encoder.state !== 'closed') encoder.close()
    },
  }
}
export async function media(
  scene: Scene,
  o: Options,
  format: string,
  signal: AbortSignal,
  progress: (n: number) => void,
) {
  const canvas =
    typeof document === 'undefined'
      ? new OffscreenCanvas(o.width, o.height)
      : document.createElement('canvas')
  canvas.width = o.width
  canvas.height = o.height
  canvas.getContext('2d', { willReadFrequently: true })
  const still = ['PNG', 'JPEG', 'WebP'].includes(format)
  const frames = Math.ceil((o.end - o.start) * o.fps - 1e-9)
  const n = still ? 1 : frames * (format === 'GIF' || format === 'Sequence' ? 1 : o.loops)
  if (!still && (frames < 2 || n > 1200 || n * o.width * o.height > 1.2e9))
    throw Error('Choose 2–1,200 frames within 1.2 billion total pixels. Reduce resolution or duration.')
  const worker =
    format === 'GIF' ? new Worker(new URL('./gif.worker.ts', import.meta.url), { type: 'module' }) : null
  const movie = ['WebM', 'MP4'].includes(format) ? await video(format, o) : null
  const files: Record<string, Uint8Array> = {}
  let bytes = 0
  try {
    for (let i = 0; i < n; i++) {
      signal.throwIfAborted()
      const t = still ? o.time : o.start + (i % frames) / o.fps
      draw(canvas, scene, o, t)
      if (still) return await encode(canvas, format, o.quality)
      if (worker) {
        const pixels = canvas.getContext('2d')!.getImageData(0, 0, o.width, o.height).data
        const delay = (Math.round(((i + 1) * 100) / o.fps) - Math.round((i * 100) / o.fps)) * 10
        const result = await request<Uint8Array<ArrayBuffer>>(
          worker,
          { pixels, o, delay, last: i === n - 1 },
          signal,
          [pixels.buffer],
        )
        if (i === n - 1) return new Blob([result], { type: 'image/gif' })
      } else if (movie) await movie.push(canvas, i)
      else {
        const blob = await encode(canvas, 'PNG', 1)
        bytes += blob.size
        if (bytes > 128 * 1024 * 1024) throw Error('Sequence exceeds 128 MiB. Shorten the range.')
        files[o.prefix + '-' + String(o.first + i).padStart(o.digits, '0') + '.png'] = new Uint8Array(
          await blob.arrayBuffer(),
        )
      }
      progress((i + 1) / n)
      await new Promise((resolve) => setTimeout(resolve, 0))
    }
    signal.throwIfAborted()
    if (movie) return await movie.finish(n)
    const { zipSync, strToU8 } = await import('fflate')
    files['manifest.json'] = strToU8(
      JSON.stringify(
        { version: 1, frames: n, duration: n / o.fps, settings: o, source: scene.project ?? scene.metadata },
        null,
        2,
      ),
    )
    return new Blob([zipSync(files, { level: 0 }) as Uint8Array<ArrayBuffer>], { type: 'application/zip' })
  } finally {
    movie?.dispose()
    worker?.terminate()
    canvas.width = canvas.height = 1
  }
}
