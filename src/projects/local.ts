import type { Scene } from '../export/scene'
export type Card = {
  id: string
  name: string
  updated: number
  thumbnail: string
  kind: string
  editable: boolean
}
export type Saved = { scene: Scene; editor?: unknown }
export let current: { card: Card; data: Saved } | undefined
function database() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const r = indexedDB.open('dotify-studio', 1)
    r.onupgradeneeded = () => {
      for (const name of ['cards', 'files']) r.result.createObjectStore(name)
    }
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  })
}
async function transact<T>(
  mode: IDBTransactionMode,
  action: (cards: IDBObjectStore, files: IDBObjectStore) => IDBRequest<T>,
) {
  const db = await database()
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(['cards', 'files'], mode)
      tx.onabort = () => reject(tx.error)
      try {
        const r = action(tx.objectStore('cards'), tx.objectStore('files'))
        tx.oncomplete = () => resolve(r.result)
      } catch (error) {
        tx.abort()
        reject(error)
      }
    })
  } finally {
    db.close()
  }
}
export const list = () => transact<Card[]>('readonly', (c) => c.getAll())
export const read = (id: string) => transact<Saved>('readonly', (_, f) => f.get(id))
export const remove = (id: string) =>
  transact('readwrite', (c, f) => {
    f.delete(id)
    return c.delete(id)
  })
export const write = (card: Card, data?: Saved) =>
  transact('readwrite', (c, f) => {
    if (data) f.put(data, card.id)
    return c.put(card, card.id)
  })
export async function resume(id: string) {
  const card = (await list()).find((c) => c.id === id)
  if (!card || !card.editable) throw Error()
  const data = await read(id)
  current = { card, data }
}
export const recovery =
  'Local storage unavailable or full. Download a .dotify backup through Export and free browser storage.'
