/**
 * Tiny gate between the preloader and the hero intro.
 * The hero builds its master timeline paused and plays it on `onSiteReady`.
 */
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
