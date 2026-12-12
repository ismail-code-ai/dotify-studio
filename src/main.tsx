import { lazy, StrictMode, Suspense, useEffect, useState } from 'react'
import { resume } from './projects/local'
import { createRoot } from 'react-dom/client'
import './styles.css'
import { Footer, Header } from './components/Chrome'
import { useTheme } from './hooks/useTheme'
import Landing from './pages/Landing'
import Presets from './pages/Presets'
import './skin.css'
const Guide = lazy(() => import('./pages/Guide'))
const Gallery = lazy(() => import('./pages/Gallery'))
const Projects = lazy(() => import('./pages/Projects'))

const Studio = lazy(async () => {
  const id = new URLSearchParams(location.search).get('project')
  if (id)
    try {
      await resume(id)
    } catch {
      return {
        default: () => (
          <main className="library site-width">
            <a href="/projects">Project unavailable. Return to projects</a>
          </main>
        ),
      }
    }
  return import('./editor/Studio')
})

function App() {
  const theme = useTheme()
  const [path, setPath] = useState(() => window.location.pathname.replace(/\/$/, '') || '/')
  useEffect(() => {
    const update = () => setPath(window.location.pathname.replace(/\/$/, '') || '/')
    window.addEventListener('popstate', update)
    return () => window.removeEventListener('popstate', update)
  }, [])
  const studio = path === '/studio'

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      {studio ? (
        <Suspense
          fallback={
            <main id="main-content" className="route-loading">
              Opening the Studio…
            </main>
          }
        >
          <Studio {...theme} />
        </Suspense>
      ) : (
        <>
          <Header {...theme} />
          <Suspense fallback={<main>Loading…</main>}>
            {path === '/gallery' ? (
              <Gallery />
            ) : path === '/projects' ? (
              <Projects />
            ) : path === '/' ? (
              <Landing />
            ) : path === '/presets' ? (
              <Presets />
            ) : path === '/docs' ? (
              <Guide />
            ) : (
              <main id="main-content" className="site-width interior">
                <h1>Page unavailable</h1>
                <p className="interior-intro">Check the address or return to DOTIFY STUDIO.</p>
                <a className="button primary" href="/">
                  Return home
                </a>
              </main>
            )}
          </Suspense>
          <Footer {...theme} />
        </>
      )}
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
