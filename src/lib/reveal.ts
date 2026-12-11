import { gsap, ScrollTrigger } from './gsap'

/**
 * Section choreography helper (same model as Section 02):
 * every block gets its own ScrollTrigger ("top 80%", once). Blocks that enter
 * together with the section keep their cue offset; blocks that enter later
 * play immediately, so nothing animates while it is off-screen.
 * `clamp()` lets blocks near the bottom of the page still fire at max scroll.
 */
export function createCueRunner() {
  let enteredAt = -1
  const delayFor = (cue: number) => {
    const now = performance.now() / 1000
    if (enteredAt < 0) enteredAt = now
    return Math.max(0, cue - (now - enteredAt))
  }
  return (trigger: Element, cue: number, build: () => gsap.core.Timeline) => {
    const tl = build().pause()
    ScrollTrigger.create({
      trigger,
      start: 'clamp(top 80%)',
      once: true,
      onEnter: () => {
        const d = delayFor(cue)
        if (d > 0) gsap.delayedCall(d, () => void tl.play())
        else tl.play()
      },
    })
    return tl
  }
}
