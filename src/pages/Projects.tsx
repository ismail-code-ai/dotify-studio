import { translate } from '../locale'
import { useEffect, useRef, useState } from 'react'
import { list, read, write, remove, recovery, type Card } from '../projects/local'
import { store } from '../projects/save'
import { parseProject, serialize } from '../export/project'
import Dialog from '../export/Dialog'
import type { Scene } from '../export/scene'
import { download } from '../export/Code'
export default function Projects() {
  const [cards, set] = useState<Card[]>([]),
    [query, search] = useState(''),
    [order, sort] = useState('Recent'),
    [status, say] = useState(''),
    [scene, preview] = useState<Scene>()
  const file = useRef<HTMLInputElement>(null)
  useEffect(() => {
    void list()
      .then(set)
      .catch(() => say(recovery))
  }, [])
  async function run(fn: () => Promise<void>) {
    try {
      say('')
      await fn()
      set(await list())
    } catch {
      say(recovery)
    }
  }
  const visible = cards
    .filter((c) => c.name.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => (order === 'Recent' ? b.updated - a.updated : a.name.localeCompare(b.name)))
  return (
    <main id="main-content" className="site-width library">
      <p className="technical-label">
        <i />
        This browser only
      </p>
      <h1>Projects</h1>
      <p>
        Clearing site data deletes local projects. Keep backups and original assets. Portable files contain
        sampled particles.
      </p>
      <div className="project-row">
        <a className="button primary" href="/studio">
          Create project ↗
        </a>
        <button onClick={() => file.current?.click()}>Import .dotify</button>
        <input
          hidden
          ref={file}
          type="file"
          accept=".dotify"
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f)
              void run(async () => {
                if (f.size > 48 * 1024 * 1024) {
                  say('Project exceeds 48 MiB')
                  return
                }
                let scene: Scene
                try {
                  scene = parseProject(await f.text())
                } catch (err) {
                  say(err instanceof Error ? err.message : 'Invalid project')
                  return
                }
                await store(f.name.replace(/\.dotify$/i, '') || 'Artwork', scene)
              })
          }}
        />
        <input
          type="search"
          aria-label="Search projects"
          placeholder="Search projects"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <select aria-label="Sort projects" value={order} onChange={(e) => sort(e.target.value)}>
          <option>Recent</option>
          <option>Name</option>
        </select>
      </div>
      <p role="status">{status}</p>
      {!visible.length && <p>No matching projects. Save artwork in Studio to see it here.</p>}
      <div className="collection">
        {visible.map((c) => (
          <article key={c.id}>
            <img src={c.thumbnail} alt="" />
            <h2 translate="no" style={{ overflowWrap: 'anywhere' }}>
              {c.name}
            </h2>
            <small>
              {c.kind} · {new Date(c.updated).toLocaleDateString()} {!c.editable && ' · Sampled only'}
            </small>
            <div className="project-row">
              {c.editable ? (
                <a
                  href={
                    '/studio?project=' +
                    c.id +
                    (c.kind === 'Spatial' ? '&space=3d' : c.kind === 'Motion' ? '&motion=0&simple=1' : '')
                  }
                >
                  Open ↗
                </a>
              ) : (
                <button onClick={() => run(async () => preview((await read(c.id)).scene))}>
                  View & export
                </button>
              )}
              <button
                onClick={() =>
                  run(async () => {
                    const name = prompt(translate('Project name'), c.name)?.trim()
                    if (name) await write({ ...c, name: name.slice(0, 80), updated: Date.now() })
                  })
                }
              >
                Rename
              </button>
              <button
                onClick={() =>
                  run(async () => {
                    await write(
                      { ...c, id: crypto.randomUUID(), updated: Date.now(), name: c.name + ' (2)' },
                      await read(c.id),
                    )
                  })
                }
              >
                Duplicate
              </button>
              <button
                onClick={() =>
                  run(async () => {
                    const blob = new Blob([serialize((await read(c.id)).scene)])
                    if (blob.size > 48 * 1024 * 1024) {
                      say('Project exceeds 48 MiB')
                      return
                    }
                    download(blob, c.name.replace(/[^a-zA-Z0-9_-]/g, '_') + '.dotify')
                  })
                }
              >
                Download
              </button>
              <button
                onClick={() =>
                  run(async () => {
                    if (confirm(translate('Delete project?') + ' ' + c.name)) await remove(c.id)
                  })
                }
              >
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>
      {scene && <Dialog input={scene} close={() => preview(undefined)} />}
    </main>
  )
}
