import vite from './vite.config'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  ...vite,
  test: { include: ['tests/**/*.unit.test.ts'] },
})
