import { forwardRef, useImperativeHandle, useLayoutEffect, useRef } from 'react'
import { onSiteReady } from '../../lib/siteReady'
import { canHover, gsap, prefersReducedMotion, type IntroHandle } from '../../lib/gsap'
import glowLeft from '../../assets/svg/glow-left.svg'
import glowRight from '../../assets/svg/glow-right.svg'
import './HeroBackground.css'

/**
 * Stationary dot grid (46.29px pitch, 2.57px dots, white @ 6.4% — from Figma),
 * a cursor-reactive spotlight that brightens nearby dots, and the warm
 * upper lighting (two blurred light-beam groups exported from Figma).
 */
export const HeroBackground = forwardRef<IntroHandle>(function HeroBackground(_, ref) {
  const root = useRef<HTMLDivElement>(null)
  const spot = useRef<HTMLDivElement>(null)
  const glows = useRef<HTMLDivElement>(null)

  useImperativeHandle(ref, () => ({
    intro: () => {
      const tl = gsap.timeline()
      tl.fromTo(
        glows.current!.children,
        { autoAlpha: 0, yPercent: -6 },
        { autoAlpha: 1, yPercent: 0, duration: 1.2, ease: 'power2.out', stagger: 0.08 },
        0,
      ).fromTo(
        root.current!.querySelector('.hero-bg__dots'),
        { autoAlpha: 0 },
        { autoAlpha: 1, duration: 0.9, ease: 'power1.out' },
        0,
      )
      return tl
    },
  }))

  // Ambient breathing of the upper light + cursor spotlight.
  useLayoutEffect(() => {
    const el = root.current!
    const hero = el.closest('.hero') as HTMLElement | null
    if (!hero) return

    // Ambient loops start with the hero intro (after the preloader), not on mount.
    const ctx = gsap.context(() => {}, el)
    const offReady = onSiteReady(() =>
      ctx.add(() => {
      if (prefersReducedMotion()) return

      gsap.to('.hero-bg__glow--left', {
        opacity: 0.78,
        xPercent: -1.5,
        duration: 7,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
        delay: 1.4,
      })
      gsap.to('.hero-bg__glow--right', {
        opacity: 0.82,
        xPercent: 1.5,
        duration: 8.5,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
        delay: 1.8,
      })
      }),
    )

    if (prefersReducedMotion() || !canHover()) return () => (offReady(), ctx.revert())

    // Spotlight follows the pointer with GSAP-ticker interpolation.
    const s = spot.current!
    const pos = { x: -9999, y: -9999, a: 0 }
    const target = { x: -9999, y: -9999, a: 0 }
    let rect = hero.getBoundingClientRect()

    const onMove = (e: PointerEvent) => {
      rect = hero.getBoundingClientRect()
      target.x = e.clientX - rect.left
      target.y = e.clientY - rect.top
      if (pos.x < -999) {
        pos.x = target.x
        pos.y = target.y
      }
      target.a = 1
    }
    const onLeave = () => {
      target.a = 0
    }
    const tick = () => {
      pos.x += (target.x - pos.x) * 0.14
      pos.y += (target.y - pos.y) * 0.14
      pos.a += (target.a - pos.a) * 0.08
      s.style.setProperty('--mx', `${pos.x.toFixed(1)}px`)
      s.style.setProperty('--my', `${pos.y.toFixed(1)}px`)
      s.style.opacity = pos.a.toFixed(3)
    }

    hero.addEventListener('pointermove', onMove)
    hero.addEventListener('pointerleave', onLeave)
    gsap.ticker.add(tick)
    return () => {
      hero.removeEventListener('pointermove', onMove)
      hero.removeEventListener('pointerleave', onLeave)
      gsap.ticker.remove(tick)
      offReady()
      ctx.revert()
    }
  }, [])

  return (
    <div className="hero-bg" ref={root} aria-hidden="true">
      <div className="hero-bg__dots" />
      <div className="hero-bg__spot" ref={spot} />
      <div className="hero-bg__glows" ref={glows}>
        <img className="hero-bg__glow hero-bg__glow--left" src={glowLeft} alt="" width={1036} height={641} fetchPriority="high" />
        <img className="hero-bg__glow hero-bg__glow--right" src={glowRight} alt="" width={943} height={669} fetchPriority="high" />
      </div>
    </div>
  )
})
