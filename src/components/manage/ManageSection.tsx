import { useLayoutEffect, useRef } from 'react'
import { gsap, prefersReducedMotion, ScrollTrigger, SplitText } from '../../lib/gsap'
import portraitJpg from '../../assets/img/portrait.jpg'
import portraitWebp from '../../assets/img/portrait.webp'
import cardPattern from '../../assets/svg/card-pattern.svg'
import { AnalyticsChart, type AnalyticsHandle } from './AnalyticsChart'
import './ManageSection.css'

/**
 * Section 02 — "Manage Your Finances Effectively" (Figma 1:5136, 1440×813).
 * Static layout is final without JS; GSAP only adds entrances + parallax.
 *
 * Choreography (seconds after the section enters, per spec):
 * 0.00 headline · 0.20 description · 0.35 portrait · 0.80 yellow card
 * 0.85 bars · 1.10 count · 1.20 caption · 1.30 line · ≈2.50 done.
 * Every block has its own ScrollTrigger ("top 80%", plays once). A block
 * that enters together with the section keeps its cue; a block that enters
 * later (short viewports) plays immediately, so nothing animates off-screen.
 */
const CUE = {
  headline: 0,
  description: 0.2,
  portrait: 0.35,
  card: 0.8,
  chart: 0.85, // bars; count +0.25 (1.10), line +0.45 (1.30) live in AnalyticsChart
  caption: 1.2,
} as const

const COUNT_TO = 200

export function ManageSection() {
  const root = useRef<HTMLElement>(null)
  const chart = useRef<AnalyticsHandle>(null)

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return
    const section = root.current!
    let enteredAt = -1
    const delayFor = (cue: number) => {
      const now = performance.now() / 1000
      if (enteredAt < 0) enteredAt = now
      return Math.max(0, cue - (now - enteredAt))
    }

    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(section)
      const once = (trigger: Element, cue: number, build: () => gsap.core.Timeline, layer?: Element) => {
        const tl = build().pause()
        ScrollTrigger.create({
          trigger,
          // clamp: the last block can still fire at max scroll. `layer` is the
          // parallax layer carrying the trigger: its current scroll offset is
          // discounted so the cue fires at the block's resting position.
          start: layer ? () => `clamp(top-=${Math.round(Number(gsap.getProperty(layer, 'y')) || 0)} 80%)` : 'clamp(top 80%)',
          once: true,
          onEnter: () => {
            const d = delayFor(cue)
            if (d > 0) gsap.delayedCall(d, () => void tl.play())
            else tl.play()
          },
        })
        return tl
      }

      /* 02 · Headline: lines rise from below through overflow masks. */
      const lines = q('.ms-headline__text')
      gsap.set(lines, { yPercent: 105 })
      once(q('.ms-headline')[0], CUE.headline, () =>
        gsap.timeline().to(lines, { yPercent: 0, duration: 0.8, stagger: 0.12, ease: 'power4.out' }),
      )

      /* 03 · Description: line by line. */
      const desc = q('.ms-desc')[0]
      const split = SplitText.create(desc, { type: 'lines', linesClass: 'ms-desc__line' })
      gsap.set(split.lines, { y: 15, autoAlpha: 0 })
      once(desc, CUE.description, () =>
        gsap.timeline().to(split.lines, {
          y: 0,
          autoAlpha: 1,
          duration: 0.6,
          stagger: 0.06,
          ease: 'power3.out',
        }),
      )

      /* 04 · Portrait: curtain clip + image settle, then gentle parallax. */
      const frame = q('.ms-portrait')[0]
      const img = q('.ms-portrait__img')[0]
      gsap.set(frame, { clipPath: 'inset(100% 0% 0% 0%)' })
      gsap.set(img, { scale: 1.18 })
      once(frame, CUE.portrait, () =>
        gsap
          .timeline()
          .to(frame, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, ease: 'power3.inOut', clearProps: 'clipPath' }, 0)
          .to(img, { scale: 1, duration: 1.6, ease: 'power3.inOut' }, 0),
        q('.ms-figure')[0],
      )

      /* 05 · Yellow card: slide in, count 0 → 200+, own parallax layer. */
      const card = q('.ms-card')[0]
      const num = q('.ms-card__num')[0]
      gsap.set(card, { x: -60, autoAlpha: 0 })
      once(card, CUE.card, () => {
        const n = { v: 0 }
        return gsap
          .timeline()
          .to(card, { x: 0, autoAlpha: 1, duration: 0.9, ease: 'power4.out' }, 0)
          .fromTo(
            n,
            { v: 0 },
            {
              v: COUNT_TO,
              duration: 0.8,
              ease: 'power3.out',
              onUpdate: () => (num.textContent = String(Math.round(n.v))),
            },
            0.1,
          )
      }, q('.ms-card-px')[0])

      /* 06 · Analytics chart (bars → count → line → indicators). */
      const chartEl = q('.ms-analytics')[0]
      chart.current!.prepare()
      once(chartEl, CUE.chart, () => chart.current!.intro(), chartEl)

      /* Layered parallax while the section scrolls IN: every layer starts offset
         by its own depth and lands on the Figma layout exactly when the whole
         section is on screen (bottom of section = bottom of viewport), so
         nothing is still moving once the content is fully visible.
         Phones get half the travel. */
      const amp = document.documentElement.dataset.bp === 'm' ? 0.5 : 1
      const settle = (target: gsap.TweenTarget, from: gsap.TweenVars) =>
        gsap.fromTo(target, from, {
          // land on the layout values for exactly the props this layer moves
          ...Object.fromEntries(
            Object.keys(from)
              .filter((k) => k !== 'transformOrigin')
              .map((k) => [k, k === 'scale' ? 1 : 0]),
          ),
          ease: 'none',
          scrollTrigger: { trigger: section, start: 'top bottom', end: 'clamp(bottom bottom)', scrub: 0.8 },
        })
      // background → foreground (bigger offset = closer layer). Each layer
      // also carries its own twist (scale / tilt) so the depth reads clearly.
      settle(q('.ms-headline__line--1'), { x: -170 * amp })
      settle(q('.ms-headline__line--2'), { x: 220 * amp })
      settle(q('.ms-headline__line--3'), { x: -130 * amp })
      settle(desc, { y: 110 * amp, x: 40 * amp })
      settle(q('.ms-figure'), { y: 120 * amp, scale: 0.84, transformOrigin: '50% 100%' }) // portrait grows into place
      settle(q('.ms-portrait__px'), { y: 90, scale: 1.12 }) // photo drifts + zooms out inside its frame
      settle(chartEl, { y: 230 * amp, x: 60 * amp }) // mid layer
      settle(q('.ms-card-px'), { y: 340 * amp, x: -50 * amp }) // closest, fastest
      settle(q('.ms-card'), { rotation: -9, transformOrigin: '100% 100%' }) // card tilts upright as it lands

      /* 07 · Caption. */
      const caption = q('.ms-caption')[0]
      gsap.set(caption, { y: 12, autoAlpha: 0 })
      once(caption, CUE.caption, () =>
        gsap.timeline().to(caption, { y: 0, autoAlpha: 1, duration: 0.6, ease: 'power3.out' }),
      )

      /* 08 · Layout can shift once webfonts / the portrait arrive. */
      // `true`: every section asks for this, so let ScrollTrigger merge them into one.
      const refresh = () => ScrollTrigger.refresh(true)
      document.fonts?.ready.then(refresh)
      if (img instanceof HTMLImageElement && !img.complete) img.addEventListener('load', refresh, { once: true })
    }, section)

    return () => ctx.revert()
  }, [])

  return (
    <section className="ms" id="manage" ref={root} aria-labelledby="ms-title">
      <div className="ms__stage">
        <h2 className="ms-headline" id="ms-title">
          <span className="ms-headline__line ms-headline__line--1">
            <span className="ms-headline__text">manage </span>
          </span>
          <span className="ms-headline__line ms-headline__line--2">
            <span className="ms-headline__text">your finances</span>
          </span>
          <span className="ms-headline__line ms-headline__line--3">
            <span className="ms-headline__text">effectively</span>
          </span>
        </h2>

        <p className="ms-desc">
          Master the Art of Financial Management: Strategies and Tools to Optimize Your Budget,
          Build Wealth, and Secure a Stable Financial Future
        </p>

        <figure className="ms-figure">
          <div className="ms-portrait">
            <div className="ms-portrait__px">
              <picture>
                <source srcSet={portraitWebp} type="image/webp" />
                <img
                  className="ms-portrait__img"
                  loading="lazy"
                  fetchPriority="low"
                  src={portraitJpg}
                  width={754}
                  height={1131}
                  alt="Portrait of a man in a dark suit and red tie, arms crossed"
                  decoding="async"
                />
              </picture>
            </div>
          </div>
          <figcaption className="ms-caption">
            Transform Your Finances: Actionable Insights and Tools for Building Wealth and Ensuring
            Financial
          </figcaption>
        </figure>

        <div className="ms-card-px">
          <div className="ms-card">
            <img loading="lazy" fetchPriority="low" className="ms-card__pattern" src={cardPattern} alt="" aria-hidden="true" />
            <p className="ms-card__value">
              <span className="sr-only">200+</span>
              <span aria-hidden="true">
                <span className="ms-card__num tabular">200</span>+
              </span>
            </p>
            <p className="ms-card__label">Countries that Support our good performance</p>
          </div>
        </div>

        <AnalyticsChart ref={chart} />
      </div>
    </section>
  )
}
