import type { Points } from './match'
export type Capture = ImageData | Points
export function openMotion(source?: Capture) {
  window.dispatchEvent(new CustomEvent('dotify-motion', { detail: source }))
}
