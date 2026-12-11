import { useLayoutEffect, useRef } from 'react'
import { onSiteReady } from '../../lib/siteReady'
import { gsap, prefersReducedMotion, ScrollTrigger } from '../../lib/gsap'
import './AmbientGradient.css'

/**
 * Bottom orange → amber → warm-white glow that hands the hero over to the
 * (future) white section. Four blurred blobs mirror Figma "Group 1171275209";
 * each drifts on its own slow sine loop (16–20s, yoyo ⇒ seamless).
 */
export function AmbientGradient() {
  const root = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return
    // Ambient loops start with the hero intro (after the preloader), not on mount.
    const ctx = gsap.context(() => {}, root)
    const offReady = onSiteReady(() =>
      ctx.add(() => {
      // Closed keyframe loops (end where they start) => seamless, organic flow.
      const loop = (target: string, keyframes: gsap.TweenVars['keyframes'], duration: number) =>
        gsap.to(target, { keyframes, duration, ease: 'none', repeat: -1 })
      const loops = [
        loop('.amb__blob--ember', { xPercent: [0, 7, -4, -8, 0], yPercent: [0, -6, 1, -3, 0], ease: 'sine.inOut' }, 13),
        loop('.amb__blob--ember-left', { xPercent: [0, 22, 8, -6, 0], yPercent: [0, 6, -8, 4, 0], scale: [1, 1.12, 0.95, 1.05, 1], ease: 'sine.inOut' }, 10),
        loop('.amb__blob--amber', { xPercent: [0, -9, 4, 7, 0], yPercent: [0, 5, -6, 2, 0], scaleX: [1, 1.08, 0.96, 1.04, 1], ease: 'sine.inOut' }, 15),
        loop('.amb__blob--white', { xPercent: [0, 3, -2, 0], yPercent: [0, 2.4, 0.8, 0], ease: 'sine.inOut' }, 12),
        // A warm flare drifting across the band.
        gsap.fromTo(
          '.amb__flare',
          { xPercent: -60, autoAlpha: 0 },
          { keyframes: { xPercent: [-60, 120, 380], autoAlpha: [0, 0.85, 0], ease: 'sine.inOut' }, duration: 11, ease: 'none', repeat: -1, delay: 2 },
        ),
      ]
      // Pause the loops while the hero is off-screen.
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top bottom',
        end: 'bottom top',
        onToggle: (self) => loops.forEach((t) => (self.isActive ? t.resume() : t.pause())),
      })
      }),
    )
    return () => (offReady(), ctx.revert())
  }, [])

  return (
    <div className="amb" ref={root} aria-hidden="true">
      <div className="amb__shade" />
      <div className="amb__blob amb__blob--ember" />
      <div className="amb__blob amb__blob--ember-left" />
      <div className="amb__blob amb__blob--amber" />
      <div className="amb__flare" />
      <div className="amb__blob amb__blob--white" />
    </div>
  )
}
