import { useEffect, useState } from 'react'

export type Theme = 'dark' | 'light'
const storageKey = 'dotify-theme'

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      return localStorage.getItem(storageKey) === 'light' ? 'light' : 'dark'
    } catch {
      return 'dark'
    }
  })

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#f5f2ec' : '#0b0b0b')
    try {
      localStorage.setItem(storageKey, theme)
    } catch {
      // Theme switching remains available when storage is disabled.
    }
  }, [theme])

  return { theme, toggleTheme: () => setTheme(value => value === 'dark' ? 'light' : 'dark') }
}
