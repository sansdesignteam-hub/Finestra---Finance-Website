import { useLayoutEffect, useRef, useState } from 'react'
import { gsap, prefersReducedMotion } from '../../lib/gsap'
import { markSiteReady } from '../../lib/siteReady'
import { LogoMark } from '../icons'
import './Preloader.css'

/**
 * Entry loader. Progress follows real work (window load + webfonts), never
 * finishes before MIN_TIME, and eases so the counter never jumps.
 * Exit: counter + brand lift out, then a black panel and an orange trail panel
 * wipe up, handing over to the hero intro (markSiteReady) as the wipe clears.
 */
const MIN_TIME = 1.8 // s
const MAX_TIME = 6 // s — never hold the site hostage on a slow asset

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

    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(el)
      const num = q('.pl__num')[0]
      const bar = q('.pl__bar-fill')[0]

      // Brand in.
      gsap
        .timeline()
        .from(q('.pl__mark'), { scale: 0.6, autoAlpha: 0, duration: 0.8, ease: 'power3.out' })
        .from(q('.pl__word-in'), { yPercent: 110, duration: 0.8, ease: 'power4.out' }, 0.15)
        .from(q('.pl__meta'), { y: 10, autoAlpha: 0, duration: 0.6, ease: 'power3.out' }, 0.25)
      gsap.to(q('.pl__mark .logo-ring'), {
        rotation: 360,
        duration: 2.4,
        ease: 'none',
        repeat: -1,
        transformOrigin: '50% 50%',
      })
      gsap.to(q('.pl__mark .logo-core'), {
        scale: 0.82,
        duration: 0.9,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1,
        transformOrigin: '50% 50%',
      })

      // Real progress target (0..1), counter chases it smoothly.
      const start = performance.now()
      let target = 0.12
      let loaded = document.readyState === 'complete'
      let fonts = false
      const onLoad = () => (loaded = true)
      window.addEventListener('load', onLoad)
      document.fonts?.ready.then(() => (fonts = true))
      const shown = { v: 0 }
      let exiting = false

      const tick = () => {
        const t = (performance.now() - start) / 1000
        const real = 0.12 + (fonts ? 0.3 : 0) + (loaded ? 0.58 : 0)
        const timeCap = Math.min(1, t / MIN_TIME) // can't outrun the minimum time
        target = Math.min(real, timeCap, 1)
        if (t > MAX_TIME) target = Math.min(1, timeCap)
        shown.v += (target - shown.v) * 0.12
        if (target === 1 && 1 - shown.v < 0.004) shown.v = 1
        const pct = Math.round(shown.v * 100)
        num.textContent = String(pct).padStart(3, '0')
        gsap.set(bar, { scaleX: shown.v })
        if (shown.v === 1 && !exiting) {
          exiting = true
          gsap.ticker.remove(tick)
          exit()
        }
      }
      gsap.ticker.add(tick)

      const exit = () => {
        gsap
          .timeline({ delay: 0.25, onComplete: finish })
          .to(q('.pl__num, .pl__meta, .pl__word-in'), { yPercent: -110, duration: 0.6, ease: 'power3.in', stagger: 0.04 }, 0)
          .to(q('.pl__mark'), { scale: 0.6, autoAlpha: 0, duration: 0.5, ease: 'power3.in' }, 0.05)
          .to(q('.pl__bar'), { scaleX: 0, transformOrigin: '100% 50%', duration: 0.5, ease: 'power3.in' }, 0)
          .to(q('.pl__panel--black'), { yPercent: -100, duration: 0.9, ease: 'power4.inOut' }, 0.55)
          .to(q('.pl__panel--orange'), { yPercent: -100, duration: 0.9, ease: 'power4.inOut' }, 0.68)
          // Hero intro starts while the panels clear the nav.
          .call(markSiteReady, [], 1.05)
      }

      return () => {
        gsap.ticker.remove(tick)
        window.removeEventListener('load', onLoad)
      }
    }, el)

    return () => {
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
          <LogoMark className="pl__mark" />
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
