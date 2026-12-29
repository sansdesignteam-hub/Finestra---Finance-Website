import { StrictMode } from 'react'
import { prerender } from 'react-dom/static'
import App from './App.tsx'

/** Build-time render of the page, used by scripts/prerender.mjs. */
export async function render(): Promise<string> {
  const { prelude } = await prerender(
    <StrictMode>
      <App />
    </StrictMode>,
    // One piece, in document order: the page must read complete without JavaScript.
    { progressiveChunkSize: Infinity },
  )
  return new Response(prelude).text()
}
