import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'

// Every load (refresh or hard refresh) starts at the hero, not at the
// browser's restored scroll position.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
window.scrollTo(0, 0)
window.addEventListener('pageshow', () => window.scrollTo(0, 0))
import './lib/stage'
import './lib/keyboard'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
