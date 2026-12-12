import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { build } from 'esbuild'

// Bundle the independent browser player as text only when the code adapter loads.
function player(): import('vite').Plugin {
  return {
    name: 'dotify-player',
    resolveId(id) {
      if (id === 'virtual:player') return '\0' + id
    },
    async load(id) {
      if (id !== '\0virtual:player') return
      const result = await build({
        entryPoints: ['src/export/player.ts'],
        bundle: true,
        write: false,
        format: 'iife',
        globalName: 'Dotify',
        target: 'es2022',
      })
      return 'export default ' + JSON.stringify(result.outputFiles[0]!.text)
    },
  }
}
export default defineConfig({
  plugins: [react(), player()],
  worker: { format: 'es', plugins: () => [player()] },
})
