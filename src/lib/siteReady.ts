/**
 * Tiny gate between the preloader and the hero intro.
 * The hero builds its master timeline paused and plays it on `onSiteReady`.
 */
/** Preloader.css hides the loader at this point if JavaScript never arrives. */
export const PRELOADER_FAILSAFE_MS = 8000

let ready = false
const waiters = new Set<() => void>()

export function onSiteReady(cb: () => void): () => void {
  if (ready) {
    cb()
    return () => {}
  }
  waiters.add(cb)
  return () => waiters.delete(cb)
}

export function markSiteReady() {
  if (ready) return
  ready = true
  waiters.forEach((cb) => cb())
  waiters.clear()
}
