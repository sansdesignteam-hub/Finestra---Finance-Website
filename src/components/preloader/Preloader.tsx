import { useLayoutEffect, useRef, useState } from 'react'
import { gsap, prefersReducedMotion } from '../../lib/gsap'
import { markSiteReady } from '../../lib/siteReady'
import { LogoMark } from '../icons'
import './Preloader.css'

/**
 * Entry loader. It is part of the prerendered HTML and its brand entrance is
 * CSS, so it shows on the first paint, before this script runs. It only covers
 * the wait for the script and the hero's own fonts and images, never the whole
 * page, and hands over to the hero intro while the panels wipe up.
 */
const MIN_SHOW = 700 // ms from navigation, so the brand registers on fast connections
const MAX_WAIT = 1500 // ms, never hold the hero for a slow font or image

/** Hero webfonts and images are in (or MAX_WAIT is over). */
function heroAssets(): Promise<unknown> {
  const images = [...document.querySelectorAll<HTMLImageElement>('.hero-bg__glow, .proof__avatar img')]
  // Only a font this device is really fetching: Apple devices use their own Didot.
  const serif = [...document.fonts].filter((f) => f.family.includes('Bodoni') && f.status === 'loading')
  return Promise.race([
    Promise.allSettled([
      ...serif.map((f) => f.loaded),
      ...images.map((img) => img.decode()),
    ]),
    new Promise((resolve) => setTimeout(resolve, MAX_WAIT)),
  ])
}

export function Preloader() {
  const root = useRef<HTMLDivElement>(null)
  const [done, setDone] = useState(false)

  useLayoutEffect(() => {
    const el = root.current!
    const html = document.documentElement
    html.classList.add('is-loading')
    const finish = () => {
      html.classList.remove('is-loading')
      setDone(true)
    }

    if (prefersReducedMotion()) {
      gsap.to(el, { autoAlpha: 0, duration: 0.3, delay: 0.2, onStart: markSiteReady, onComplete: finish })
      return () => html.classList.remove('is-loading')
    }

    let alive = true
    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(el)
      const num = q('.pl__num')[0]
      const bar = q('.pl__bar-fill')[0]

      gsap.to(q('.pl__mark .logo-ring'), {
        rotation: 360,
        duration: 2.4,
        ease: 'none',
        repeat: -1,
        transformOrigin: '50% 50%',
      })

      const shown = { v: 0 }
      const count = (to: number, duration: number) =>
        gsap.to(shown, {
          v: to,
          duration,
          ease: 'power2.out',
          onUpdate: () => {
            num.textContent = String(Math.round(shown.v * 100)).padStart(3, '0')
            gsap.set(bar, { scaleX: shown.v })
          },
        })

      const exit = () => {
        gsap
          .timeline({ onComplete: finish })
          .to(q('.pl__num, .pl__meta, .pl__word-in'), { yPercent: -110, duration: 0.35, ease: 'power3.in', stagger: 0.03 }, 0)
          .to(q('.pl__meta'), { autoAlpha: 0, duration: 0.3 }, 0) // no mask of its own
          .to(q('.pl__mark'), { scale: 0.6, autoAlpha: 0, duration: 0.3, ease: 'power3.in' }, 0.03)
          .to(q('.pl__bar'), { scaleX: 0, transformOrigin: '100% 50%', duration: 0.3, ease: 'power3.in' }, 0)
          .to(q('.pl__panel--black'), { yPercent: -100, duration: 0.65, ease: 'power3.inOut' }, 0.2)
          .to(q('.pl__panel--orange'), { yPercent: -100, duration: 0.65, ease: 'power3.inOut' }, 0.28)
          // Hero intro starts while the panels clear the headline.
          .call(markSiteReady, [], 0.3)
      }

      // On a slow connection the brand has been up long enough: go straight to 100.
      const wait = Math.max(0.05, (MIN_SHOW - performance.now()) / 1000)
      const counted = new Promise<void>((resolve) => void count(0.85, wait).then(() => resolve()))
      void Promise.all([counted, heroAssets()]).then(() => {
        if (alive) ctx.add(() => void count(1, 0.15).then(exit))
      })
    }, el)

    return () => {
      alive = false
      ctx.revert()
      html.classList.remove('is-loading')
    }
  }, [])

  if (done) return null

  return (
    <div className="pl" ref={root} role="status" aria-live="polite" aria-label="Loading Finestra">
      <div className="pl__panel pl__panel--orange" aria-hidden="true" />
      <div className="pl__panel pl__panel--black" aria-hidden="true">
        <div className="pl__brand">
          <span className="pl__mark-wrap">
            <LogoMark className="pl__mark" />
          </span>
          <span className="pl__word">
            <span className="pl__word-in">Finestra</span>
          </span>
        </div>

        <div className="pl__foot">
          <span className="pl__count">
            <span className="pl__num tabular">000</span>
          </span>
          <span className="pl__meta">
            <span>Smart Money Work</span>
            <span>©{new Date().getFullYear()}</span>
          </span>
        </div>
        <div className="pl__bar">
          <span className="pl__bar-fill" />
        </div>
      </div>
    </div>
  )
}
