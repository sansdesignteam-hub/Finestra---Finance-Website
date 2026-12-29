import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './fonts.css'
import './index.css'

// Every load (refresh or hard refresh) starts at the hero, not at the
// browser's restored scroll position.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
window.scrollTo(0, 0)
window.addEventListener('pageshow', () => window.scrollTo(0, 0))
import './lib/stage'
import './lib/keyboard'
import App from './App.tsx'

const root = document.getElementById('root')!
const app = (
  <StrictMode>
    <App />
  </StrictMode>
)
// Production HTML is prerendered (scripts/prerender.mjs); the dev server's is empty.
if (root.firstElementChild) hydrateRoot(root, app)
else createRoot(root).render(app)
