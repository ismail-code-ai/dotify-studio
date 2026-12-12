import { useSyncExternalStore } from 'react'
type LanguageCode = 'en' | 'fr' | 'ar'
let locale: LanguageCode = 'en'
try {
  const value = localStorage.getItem('dotify-locale')
  if (value === 'fr' || value === 'ar') locale = value
} catch {
  /* temporary session */
}
const listeners = new Set<() => void>()
let lookup = (s: string) => s
export function translate(text: string) {
  return lookup(text)
}
// Remember the source string for each live node. Switching language must
// preserve editor state and keep select values equal to engine identifiers.
const originals = new WeakMap<Node, Map<string, [string, string]>>()
const attributes = ['aria-label', 'title', 'placeholder', 'alt', 'label']
function localize(node: Node) {
  if (node instanceof Element && node.matches('script,style,code,pre,textarea,[translate=no],.language'))
    return
  if (node.nodeType === Node.TEXT_NODE || node instanceof Element) {
    const fields = node.nodeType === Node.TEXT_NODE ? [''] : attributes
    for (const key of fields) {
      const value = key ? (node as Element).getAttribute(key) : node.nodeValue
      if (!value?.trim()) continue
      const history = originals.get(node) ?? new Map<string, [string, string]>()
      const last = history.get(key)
      const raw = last?.[1] === value ? last[0] : value
      const next = translate(raw)
      if (value === next) continue
      if (node.parentElement instanceof HTMLOptionElement && !node.parentElement.hasAttribute('value'))
        node.parentElement.value = node.parentElement.text
      history.set(key, [raw, next])
      originals.set(node, history)
      if (key) (node as Element).setAttribute(key, next)
      else node.nodeValue = next
    }
  }
  node.childNodes.forEach(localize)
}
const observer = new MutationObserver((entries) => {
  for (const entry of entries) {
    const el = entry.target instanceof Element ? entry.target : entry.target.parentElement
    if (!el || el.closest('code,pre,textarea,[translate=no],.language')) continue
    if (entry.type === 'childList') entry.addedNodes.forEach(localize)
    else localize(entry.target)
  }
})
async function change(value: LanguageCode) {
  locale = value
  const fn = value === 'en' ? (s: string) => s : (await import('./phrases')).dictionary(value)
  if (value !== locale) return
  lookup = fn
  document.documentElement.lang = value
  document.dir = value === 'ar' ? 'rtl' : 'ltr'
  observer.disconnect()
  localize(document.body)
  if (value !== 'en')
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: attributes,
    })
  listeners.forEach((fn) => fn())
}
if (locale !== 'en') void change(locale)
function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
export function Language() {
  const value = useSyncExternalStore(subscribe, () => locale)
  return (
    <select
      aria-label={value === 'en' ? 'Language' : value === 'ar' ? 'اللغة' : 'Langue'}
      className="language"
      value={value}
      onChange={(e) => {
        try {
          localStorage.setItem('dotify-locale', e.target.value)
        } catch {
          /* session only */
        }
        void change(e.target.value as LanguageCode)
      }}
    >
      <option value="en">EN</option>
      <option value="fr">FR</option>
      <option value="ar">عربي</option>
    </select>
  )
}
