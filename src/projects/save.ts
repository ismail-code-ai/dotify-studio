import { prepare } from '../export/prepare'
import { draw } from '../export/render'
import { initial } from '../export/settings'
import type { Input, Scene } from '../export/scene'
import { write } from './local'
export async function store(
  name: string,
  input: Input | Scene,
  editor?: unknown,
  id = crypto.randomUUID() as string,
) {
  const scene = 'version' in input ? input : prepare(input)
  const canvas = document.createElement('canvas')
  draw(
    canvas,
    scene,
    {
      ...initial(scene, 'PNG'),
      width: 400,
      height: 300,
      count: scene.kind === 'Planar' ? scene.a.sizes.length : 20000,
    },
    scene.time,
  )
  const card = {
    id,
    name: name.trim().slice(0, 80),
    updated: Date.now(),
    thumbnail: canvas.toDataURL('image/png'),
    kind: scene.kind,
    editable: !!editor || !!scene.project,
  }
  await write(card, { scene, editor })
  return card
}
