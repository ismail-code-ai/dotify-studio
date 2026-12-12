import type { Options } from './scene'
export function reactEntry(
  files: Record<string, string>,
  deps: Record<string, string>,
  o: Options,
  typed: boolean,
  extension: string,
) {
  const component = o.component

  deps.react = deps['react-dom'] = '19.1.10'
  files['src/' + component + '.' + extension] = `import React, {useEffect, useRef} from 'react'
import {mount} from './particles.js'
export default function ${component}({autoplay=${o.autoplay}, interactive=${o.interactive}, controls=${o.controls}}${typed ? ': {autoplay?:boolean; interactive?:boolean; controls?:boolean}' : ''}) {
  const host = useRef${typed ? '<HTMLDivElement>' : ''}(null)
  useEffect(() => {
    const player = mount(host.current${typed ? '!' : ''}, {autoplay, interactive, controls})
    return () => player.dispose()
  }, [autoplay, interactive, controls])
  return <div ref={host}/>
}`
  const main = `import React from 'react'
import {createRoot} from 'react-dom/client'
import ${component} from './${component}'
createRoot(document.querySelector('${o.selector}')${typed ? '!' : ''}).render(<${component}/>)`
  if (typed) {
    deps['@types/react'] = '19.1.17'
    deps['@types/react-dom'] = '19.1.11'
    deps.typescript = '5.9.3'
    files['src/particles.d.ts'] =
      'export function mount(host: HTMLElement, settings?: Record<string,unknown>): {dispose():void;play():void;pause():void;seek(t:number):void;resize():void}'
    files['tsconfig.json'] = JSON.stringify(
      {
        compilerOptions: {
          strict: true,
          noEmit: true,
          target: 'ES2022',
          jsx: 'react-jsx',
          module: 'ESNext',
          moduleResolution: 'Bundler',
          allowSyntheticDefaultImports: true,
        },
      },
      null,
      2,
    )
  }
  return main
}
