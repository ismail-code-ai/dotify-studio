import { cloud, svg } from './files'
import { serialize, parseProject } from './project'
self.onmessage = ({ data: { scene, o, format, text } }) => {
  try {
    const result =
      text !== undefined
        ? parseProject(text)
        : format === 'SVG'
          ? svg(scene, o)
          : format === 'DOTIFY'
            ? serialize(scene)
            : cloud(scene, o, format)
    if (format === 'DOTIFY') parseProject(result as string)
    self.postMessage({ result })
  } catch (e) {
    self.postMessage({ error: String(e) })
  }
}
