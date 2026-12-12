import type { Source } from '../engines/importImage'
import type { Settings } from '../engines/image'

let pending: { source: Source; settings: Settings } | undefined

export function continueInStudio(source: Source, settings: Settings) {
  pending = { source, settings }
  window.history.pushState(null, '', '/studio')
  window.dispatchEvent(new PopStateEvent('popstate'))
  window.scrollTo(0, 0)
}

export function getTransfer() {
  return pending
}

export function clearTransfer() {
  pending = undefined
}
