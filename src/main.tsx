import { lazy, StrictMode, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import { Footer, Header } from './components/Chrome'
import { useTheme } from './hooks/useTheme'
import Landing from './pages/Landing'
import Presets from './pages/Presets'
import Guide from './pages/Guide'

const Studio = lazy(() => import('./editor/Studio'))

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
      <a className="skip-link" href="#main-content">Skip to content</a>
      {studio ? (
        <Suspense fallback={<main id="main-content" className="route-loading">Opening the Studio…</main>}>
          <Studio {...theme} />
        </Suspense>
      ) : (
        <>
          <Header {...theme} />
          {path === '/' ? <Landing /> : path === '/presets' ? <Presets /> : path === '/docs' ? <Guide /> : (
            <main id="main-content" className="site-width interior">
              <h1>Page unavailable</h1><p className="interior-intro">Check the address or return to DOTIFY STUDIO.</p>
              <a className="button primary" href="/">Return home</a>
            </main>
          )}
          <Footer />
        </>
      )}
    </>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
