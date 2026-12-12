declare module 'gifenc' {
  export function GIFEncoder(): {
    writeFrame: (pixels: Uint8Array, w: number, h: number, options: object) => void
    finish: () => void
    bytes: () => Uint8Array
  }
  export function quantize(data: Uint8ClampedArray, n: number, options: object): number[][]
  export function applyPalette(data: Uint8ClampedArray, palette: number[][], format: string): Uint8Array
}
declare module 'virtual:player' {
  const script: string
  export default script
}
