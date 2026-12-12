import { useState } from 'react'
export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
export type Package = { files: Record<string, string>; html: string }
export function Code({ pkg }: { pkg: Package }) {
  const [tab, select] = useState(Object.keys(pkg.files)[0]!)
  const [message, set] = useState('')
  const source = pkg.files[tab]!
  return (
    <div className="ex-code">
      <details>
        <summary>Installation and usage</summary>
        <p translate="no" dir="ltr">{pkg.files['README.md'] ?? 'Open index.html directly. No network required.'}</p>
      </details>
      <nav translate="no" dir="ltr">
        {Object.keys(pkg.files).map((f) => (
          <button
            type="button"
            key={f}
            aria-pressed={f === tab}
            onClick={() => {
              select(f)
              set('')
            }}
          >
            {f}
          </button>
        ))}
      </nav>
      <pre tabIndex={0}>
        {source
          .slice(0, 5000)
          .split(/(\b(?:const|let|function|return|export|import|from|class|if|new|default)\b|"[^"\n]*")/g)
          .map((v, i) => (i % 2 ? <b key={i}>{v}</b> : v))}
        {source.length > 5000 ? '\n… Preview limited to 5,000 characters.' : ''}
      </pre>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(source)
            set('Copied')
          } catch {
            set('Clipboard unavailable. Download this file.')
          }
        }}
      >
        Copy code
      </button>
      <button type="button" onClick={() => download(new Blob([source]), tab.split('/').pop()!)}>
        Download file
      </button>{' '}
      {message}
    </div>
  )
}
