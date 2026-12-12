import { ArrowUpRight, Menu, Moon, Sun, X } from 'lucide-react'
import { useState } from 'react'
import type { Theme } from '../hooks/useTheme'
import { Language } from '../locale'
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
        <nav
          className={open ? 'site-nav is-open' : 'site-nav'}
          id="site-navigation"
          aria-label="Main navigation"
        >
          <a href="/#explore" onClick={() => setOpen(false)}>
            Explore
          </a>
          <a href="/#work" onClick={() => setOpen(false)}>
            Create
          </a>
          <a href="/gallery" aria-current={path === '/gallery' ? 'page' : undefined}>
            Gallery
          </a>
          <a href="/projects" aria-current={path === '/projects' ? 'page' : undefined}>
            Projects
          </a>
          <a href="/docs" aria-label="Guide" aria-current={path === '/docs' ? 'page' : undefined}>
            Documentation
          </a>
        </nav>
        <div className="header-actions">
          <Language />
          <ThemeButton {...props} />
          <a className="button primary header-cta" href="/studio">
            Open Studio <ArrowUpRight size={15} />
          </a>
          <button
            className="icon-button menu-toggle"
            aria-label={open ? 'Close navigation' : 'Open navigation'}
            aria-expanded={open}
            aria-controls="site-navigation"
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </div>
    </header>
  )
}

export function Footer(props: ThemeProps) {
  return (
    <footer className="site-footer">
      <div className="site-width footer-inner">
        <Brand />
        <Language />
        <button className="icon-button" aria-label="Toggle theme" onClick={props.toggleTheme}>
          <Moon size={16} />
        </button>
        <p>Image processing stays on your device.</p>
        <nav aria-label="Footer navigation">
          <a href="/#work">Conversion lab</a>
          <a href="/gallery">Gallery</a>
          <a href="/projects">Projects</a>
          <a href="/#privacy">Privacy</a>
          <a href="https://github.com/ismail-code-ai/dotify-studio" rel="noreferrer">GitHub</a>
          <a href="/docs">Guide</a>
          <a href="/studio">
            Studio <ArrowUpRight size={13} />
          </a>
        </nav>
      </div>
    </footer>
  )
}
