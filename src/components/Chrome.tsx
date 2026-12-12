import { ArrowUpRight, Menu, Moon, Sun, X } from 'lucide-react'
import { useState } from 'react'
import type { Theme } from '../hooks/useTheme'
import { Brand } from './Brand'

export type ThemeProps = { theme: Theme; toggleTheme: () => void }

export function ThemeButton({ theme, toggleTheme }: ThemeProps) {
  const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
  return (
    <button className="icon-button theme-toggle" onClick={toggleTheme} aria-label={label} title={label}>
      {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  )
}

export function Header(props: ThemeProps) {
  const [open, setOpen] = useState(false)
  const path = window.location.pathname
  return (
    <header className="site-header">
      <div className="site-width header-inner">
        <Brand />
        <nav className={open ? 'site-nav is-open' : 'site-nav'} id="site-navigation" aria-label="Main navigation">
          <a href="/#work" onClick={() => setOpen(false)}>Conversion lab</a>
          <a href="/#gallery" onClick={() => setOpen(false)}>Studies</a>
          <a href="/presets" aria-current={path === '/presets' ? 'page' : undefined}>Presets</a>
          <a href="/docs" aria-current={path === '/docs' ? 'page' : undefined}>Guide</a>
        </nav>
        <div className="header-actions">
          <ThemeButton {...props} />
          <a className="button primary header-cta" href="/studio">Open Studio <ArrowUpRight size={15} /></a>
          <button className="icon-button menu-toggle" aria-label={open ? 'Close navigation' : 'Open navigation'}
            aria-expanded={open} aria-controls="site-navigation" onClick={() => setOpen(!open)}>
            {open ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </div>
    </header>
  )
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-width footer-inner">
        <Brand />
        <p>Image processing stays on your device.</p>
        <nav aria-label="Footer navigation">
          <a href="/#work">Conversion lab</a>
          <a href="/#privacy">Privacy</a>
          <a href="/docs">Guide</a>
          <a href="/studio">Studio <ArrowUpRight size={13} /></a>
        </nav>
      </div>
    </footer>
  )
}
