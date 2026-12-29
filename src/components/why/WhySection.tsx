import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { gsap, prefersReducedMotion, ScrollTrigger, SplitText } from '../../lib/gsap'
import { createCueRunner } from '../../lib/reveal'
import { BoardsIcon, SupportIcon, UsersIcon } from '../sectionIcons'
import './WhySection.css'

/**
 * Section 03 — "Why Choose Us" (Figma 1:5175, 1440×716, white).
 * Kinetic statistics: masked headline, then each column rolls its digits
 * vertically like an odometer, with the unit (+ / %) settling last.
 */
type Stat = {
  key: string
  label: string
  Icon: (p: object) => ReactNode
  value: string // exact Figma value, digits roll, letters stay
  unit: string
  text: string
}

const STATS: Stat[] = [
  { key: 'customers', label: 'Customers', Icon: UsersIcon, value: '20K', unit: '+', text: 'In 38 countries, we work as one global team to help clients' },
  { key: 'impact', label: 'Impact', Icon: SupportIcon, value: '98', unit: '%', text: 'We have worked with 89% of the Global 500 companies.' },
  { key: 'experience', label: 'Experience', Icon: BoardsIcon, value: '89', unit: '%', text: 'We started with a ebellious mindset and set ourselves the challange' },
]

const CUE = { headline: 0, description: 0.2, stats: 0.35 } as const

/** Every column starts at 0 and counts up to its digit; later columns add full turns (odometer). */
const rollSequence = (target: number, turns: number) => {
  const seq: number[] = []
  for (let i = 0; i < 10 * turns; i++) seq.push(i % 10)
  for (let d = 0; d <= target; d++) seq.push(d)
  return seq
}

export function WhySection() {
  const root = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return
    const section = root.current!
    const once = createCueRunner()
    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(section)

      /* Headline: one mask per line, translateY 105% → 0. */
      const lines = q('.wy-headline__text')
      gsap.set(lines, { yPercent: 105 })
      once(q('.wy-headline')[0], CUE.headline, () =>
        gsap.timeline().to(lines, { yPercent: 0, duration: 0.8, stagger: 0.12, ease: 'power4.out' }),
      )

      /* Supporting description: line by line (same treatment as Section 02). */
      const desc = q('.wy-desc')[0]
      const split = SplitText.create(desc, { type: 'lines', linesClass: 'wy-desc__line' })
      gsap.set(split.lines, { y: 15, autoAlpha: 0 })
      once(desc, CUE.description, () =>
        gsap.timeline().to(split.lines, { y: 0, autoAlpha: 1, duration: 0.6, stagger: 0.06, ease: 'power3.out' }),
      )

      /* Statistic columns. */
      q('.wy-stat').forEach((col, ci) => {
        const $ = gsap.utils.selector(col)
        const chip = $('.wy-chip')[0]
        const chipIcon = $('.wy-chip svg')[0]
        const unit = $('.wy-stat__unit-text')[0]
        const text = $('.wy-stat__text')[0]
        const sep = section.querySelectorAll('.wy-sep')[ci - 1] as Element | undefined

        // Build odometer strips inside each digit mask (JS only; plain text without JS).
        const strips: { el: HTMLElement; steps: number }[] = []
        $('.wy-glyph--digit').forEach((g, gi) => {
          const target = Number(g.dataset.d)
          const seq = rollSequence(target, gi) // starts at 0; later digits travel further
          const strip = document.createElement('span')
          strip.className = 'wy-strip'
          strip.setAttribute('aria-hidden', 'true')
          strip.innerHTML = seq.map((d) => `<span class="wy-strip__d">${d}</span>`).join('')
          const inner = g.querySelector('.wy-glyph__in') as HTMLElement
          inner.style.visibility = 'hidden'
          g.appendChild(strip)
          strips.push({ el: strip, steps: seq.length - 1 })
        })

        gsap.set(chip, { clipPath: 'inset(0% 100% 0% 0% round 4px)' })
        gsap.set(chipIcon, { scale: 0, rotation: -30 })
        gsap.set($('.wy-glyph--letter .wy-glyph__in'), { yPercent: 110 })
        gsap.set(unit, { yPercent: 120, autoAlpha: 0 })
        gsap.set(text, { y: 12, autoAlpha: 0 })
        if (sep) gsap.set(sep, { scaleY: 0, transformOrigin: '50% 0%' })

        once(col, CUE.stats + ci * 0.15, () => {
          const tl = gsap.timeline()
          tl.to(chip, { clipPath: 'inset(0% 0% 0% 0% round 4px)', duration: 0.6, ease: 'power3.out', clearProps: 'clipPath' }, 0)
            .to(chipIcon, { scale: 1, rotation: 0, duration: 0.5, ease: 'back.out(2.2)' }, 0.15)
          if (sep) tl.to(sep, { scaleY: 1, duration: 1.1, ease: 'power2.inOut' }, 0.1)
          strips.forEach((s, i) =>
            tl.fromTo(
              s.el,
              { yPercent: 0 },
              {
                yPercent: (-100 * s.steps) / (s.steps + 1),
                duration: 1.5 + i * 0.25,
                ease: 'power4.out',
                onComplete: () => {
                  // Hand back to the real text node (kerning, selection, crisp AA).
                  const host = s.el.parentElement
                  s.el.remove()
                  host?.querySelector<HTMLElement>('.wy-glyph__in')?.style.removeProperty('visibility')
                },
              },
              0.2 + i * 0.06,
            ),
          )
          tl.to($('.wy-glyph--letter .wy-glyph__in'), { yPercent: 0, duration: 0.9, ease: 'power4.out' }, 0.55)
            .to(unit, { yPercent: 0, autoAlpha: 1, duration: 0.7, ease: 'power3.out' }, 1.15)
            .to(text, { y: 0, autoAlpha: 1, duration: 0.6, ease: 'power3.out' }, 0.9)
          return tl
        })
      })

      document.fonts?.ready.then(() => ScrollTrigger.refresh(true))
    }, section)
    return () => {
      ctx.revert()
      section.querySelectorAll('.wy-strip').forEach((s) => s.remove())
      section.querySelectorAll<HTMLElement>('.wy-glyph__in').forEach((g) => g.style.removeProperty('visibility'))
    }
  }, [])

  return (
    <section className="wy" id="why" ref={root} aria-labelledby="wy-title">
      <div className="wy__stage">
        <h2 className="wy-headline" id="wy-title">
          <span className="wy-headline__line wy-headline__line--1">
            <span className="wy-headline__text">Why </span>
          </span>
          <span className="wy-headline__line wy-headline__line--2">
            <span className="wy-headline__text">CHOOSE</span>
          </span>
          <span className="wy-headline__line wy-headline__line--3">
            <span className="wy-headline__text">US</span>
          </span>
        </h2>

        <p className="wy-desc">
          Whatever your customers' payment preferences, we’ll help you find the right solution for
          your business.
        </p>

        <span className="wy-sep wy-sep--1" aria-hidden="true" />
        <span className="wy-sep wy-sep--2" aria-hidden="true" />

        {STATS.map(({ key, label, Icon, value, unit, text }) => (
          <div className={`wy-stat wy-stat--${key}`} key={key}>
            <span className="wy-chip">
              <Icon />
              <span>{label}</span>
            </span>
            <p className="wy-stat__value">
              <span className="sr-only">
                {value}
                {unit}
              </span>
              <span className="wy-stat__num" aria-hidden="true">
                {[...value].map((ch, i) => {
                  const digit = /\d/.test(ch)
                  return (
                    <span
                      key={i}
                      className={`wy-glyph ${digit ? 'wy-glyph--digit' : 'wy-glyph--letter'}`}
                      data-d={digit ? ch : undefined}
                    >
                      <span className="wy-glyph__in">{ch}</span>
                    </span>
                  )
                })}
              </span>
              <span className="wy-stat__unit" aria-hidden="true">
                <span className="wy-stat__unit-text">{unit}</span>
              </span>
            </p>
            <p className="wy-stat__text">{text}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
