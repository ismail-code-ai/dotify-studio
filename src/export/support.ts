import type { Options } from './scene'
export function request<T>(
  worker: Worker,
  data: unknown,
  signal: AbortSignal,
  transfer: Transferable[] = [],
  progress?: (v: number) => void,
) {
  return new Promise<T>((resolve, reject) => {
    signal.throwIfAborted()
    const abort = () => reject(signal.reason)
    signal.addEventListener('abort', abort, { once: true })
    worker.onerror = (e) => {
      signal.removeEventListener('abort', abort)
      reject(Error(e.message || 'Worker unavailable'))
    }
    worker.onmessage = (e) => {
      if (typeof e.data.progress === 'number') {
        progress?.(e.data.progress)
        return
      }
      signal.removeEventListener('abort', abort)
      if (e.data.error) reject(Error(e.data.error))
      else resolve(e.data.result)
    }
    worker.postMessage(data, transfer)
  })
}
export async function supported(format: string, o: Options) {
  if (typeof VideoEncoder === 'undefined') return false
  const config = {
    codec: format === 'WebM' ? 'vp8' : 'avc1.420034',
    width: o.width,
    height: o.height,
    bitrate: o.mbps * 1e6,
    framerate: o.fps,
  }
  try {
    return (await VideoEncoder.isConfigSupported(config)).supported ? config : false
  } catch {
    return false
  }
}
