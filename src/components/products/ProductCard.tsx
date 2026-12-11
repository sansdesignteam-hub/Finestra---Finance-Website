import { useLayoutEffect, useRef } from 'react'
import { canHover, gsap, prefersReducedMotion } from '../../lib/gsap'
import './ProductCard.css'

/**
 * Section 04 — "Check our product services" card (Figma 1:5213, 524×463).
 *
 * Background = the original Figma "Group 1171275209": navy base + four blurred
 * rounded blobs (ember, ember-left, amber, warm white @94%) on a 7.5° diagonal.
 * Same recipe as the hero AmbientGradient, here with three wrappers per layer:
 *   .pc-bg      clip + radius (static)
 *   .pc-follow  cursor reaction (≤ 3% of the card, quickTo, eased)
 *   .pc-layer   ambient loop (translate 12–22%, rotate ±10–14°, scale 1.05–1.2,
 *               sine.inOut, yoyo, 4–6s ⇒ no visible reset)
 *   .pc-blob    exact Figma geometry (matrix + size + radius + blur)
 * Text, menu icon and CTA live outside .pc-bg, so they never move.
 */

type Loop = { x: number; y: number; r: number; s: number; d: number }

/**
 * One ambient path per layer. Each layer sweeps between two extremes
 * (x/y = ±% of the card, rotation ±°, scale 1.05 → 1.15) with sine.inOut + yoyo,
 * so it never resets. Durations differ (4–6s) so the layers drift out of phase.
 */
const LOOPS: Record<string, Loop> = {
  // The bands are much wider than the card, so sideways drift barely reads.
  // Visible motion comes from vertical sweeps (across the band) and tilt,
  // with neighbouring layers moving against each other.
  ember: { x: 18, y: -16, r: -14, s: 1.2, d: 4.6 },
  emberLeft: { x: 22, y: 18, r: 14, s: 1.2, d: 3.8 },
  amber: { x: -20, y: -16, r: 12, s: 1.18, d: 5.2 },
  glow: { x: -22, y: 16, r: 12, s: 1.2, d: 4.2 },
  white: { x: 12, y: 7, r: -6, s: 1.12, d: 5.8 },
}

export function ProductCard() {
  const root = useRef<HTMLAnchorElement>(null)

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return
    const card = root.current!
    const ctx = gsap.context(() => {
      const loops = Object.entries(LOOPS).map(([key, l]) =>
        gsap.fromTo(
          `.pc-layer--${key}`,
          // Colour layers only rise (into the navy), the white layer only sinks,
          // so the white never swallows the orange band.
          { xPercent: -l.x, yPercent: key === 'white' ? 0 : 4, rotation: -l.r, scale: 1.05 },
          {
            xPercent: l.x,
            yPercent: key === 'white' ? Math.abs(l.y) : -Math.abs(l.y),
            rotation: l.r,
            scale: l.s,
            duration: l.d,
            ease: 'sine.inOut',
            repeat: -1,
            yoyo: true,
            // start mid-sweep so motion is visible immediately
            delay: 0,
          },
        ).progress(0.5),
      )

      // Warm flare drifting along the diagonal band (same idea as the hero glow).
      loops.push(
        gsap.fromTo(
          '.pc-flare',
          { xPercent: -80, yPercent: 30, autoAlpha: 0 },
          {
            keyframes: { xPercent: [-80, 60, 200], yPercent: [30, 0, -30], autoAlpha: [0, 0.9, 0], ease: 'sine.inOut' },
            duration: 4.5,
            ease: 'none',
            repeat: -1,
            repeatDelay: 0.2,
          },
        ),
      )

      // Pause while the card is off-screen.
      const io = new IntersectionObserver(([e]) =>
        loops.forEach((t) => (e.isIntersecting ? t.resume() : t.pause())),
      )
      io.observe(card)

      // Cursor reaction: the whole gradient leans ≤3% toward the pointer.
      if (canHover()) {
        const follow = card.querySelector('.pc-follow')!
        const toX = gsap.quickTo(follow, 'xPercent', { duration: 1.4, ease: 'power3.out' })
        const toY = gsap.quickTo(follow, 'yPercent', { duration: 1.4, ease: 'power3.out' })
        const onMove = (e: PointerEvent) => {
          const b = card.getBoundingClientRect()
          toX(((e.clientX - b.left) / b.width - 0.5) * 6) // −3 … 3 %
          toY(((e.clientY - b.top) / b.height - 0.5) * 6)
        }
        const onEnter = () => gsap.to(follow, { scale: 1.04, duration: 1.2, ease: 'power3.out', overwrite: 'auto' })
        const onLeave = () => {
          toX(0)
          toY(0)
          gsap.to(follow, { scale: 1, duration: 1.2, ease: 'power3.out', overwrite: 'auto' })
        }
        card.addEventListener('pointerenter', onEnter)
        card.addEventListener('pointermove', onMove)
        card.addEventListener('pointerleave', onLeave)
        return () => {
          io.disconnect()
          card.removeEventListener('pointermove', onMove)
          card.removeEventListener('pointerleave', onLeave)
          card.removeEventListener('pointerenter', onEnter)
        }
      }
      return () => io.disconnect()
    }, card)
    return () => ctx.revert()
  }, [])

  return (
    <a className="pc" href="#products" ref={root}>
      <div className="pc-bg" aria-hidden="true">
        <div className="pc-follow">
          <div className="pc-layer pc-layer--ember">
            <div className="pc-blob pc-blob--ember" />
          </div>
          <div className="pc-layer pc-layer--emberLeft">
            <div className="pc-blob pc-blob--ember-left" />
          </div>
          <div className="pc-layer pc-layer--amber">
            <div className="pc-blob pc-blob--amber" />
          </div>
          <div className="pc-layer pc-layer--glow">
            <div className="pc-glow" />
          </div>
          <div className="pc-flare" />
          <div className="pc-layer pc-layer--white">
            <div className="pc-blob pc-blob--white" />
          </div>
        </div>
        <div className="pc-veil" />
      </div>

      <h3 className="pc__title">Check our product services</h3>
      <svg className="pc__menu" width="24" height="24" viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
        <path d="M12 7.2a2.4 2.4 0 1 1 0-4.8 2.4 2.4 0 0 1 0 4.8Z" />
        <path d="M12 14.4a2.4 2.4 0 1 1 0-4.8 2.4 2.4 0 0 1 0 4.8Z" />
        <path d="M12 21.6a2.4 2.4 0 1 1 0-4.8 2.4 2.4 0 0 1 0 4.8Z" />
      </svg>
      <span className="pc__cta" aria-hidden="true">
        <span className="pc__arrows">
          <svg className="pc__arrow" width="72.43" height="72.43" viewBox="0 0 73 73" fill="none">
            <path
              d="M49.7942 43.7585V22.6337H28.6694M49.7942 22.6337L22.6337 49.7942"
              stroke="#fff"
              strokeWidth="4.26786"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <svg className="pc__arrow pc__arrow--next" width="72.43" height="72.43" viewBox="0 0 73 73" fill="none">
            <path
              d="M49.7942 43.7585V22.6337H28.6694M49.7942 22.6337L22.6337 49.7942"
              stroke="#fff"
              strokeWidth="4.26786"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </span>
    </a>
  )
}
