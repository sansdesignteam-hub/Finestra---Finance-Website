import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { canHover, gsap, prefersReducedMotion, ScrollTrigger, SplitText } from '../../lib/gsap'
import { createCueRunner } from '../../lib/reveal'
import tilePattern from '../../assets/svg/tile-pattern.svg'
import { ProductCard } from '../products/ProductCard'
import {
  BriefcaseIcon,
  ChartSquareBarIcon,
  ClipboardCheckIcon,
  CreditCardIcon,
  NewspaperIcon,
  OfficeBuildingIcon,
} from '../sectionIcons'
import './ServicesSection.css'

/** Section 04 — "Choose the Right Services" (Figma 1:5209, 1440×919). */
const SERVICES: { label: string; Icon: (p: { className?: string }) => ReactNode }[] = [
  { label: 'Business', Icon: BriefcaseIcon },
  { label: 'Checking', Icon: ClipboardCheckIcon },
  { label: 'Credit Cards', Icon: CreditCardIcon },
  { label: 'Savings', Icon: NewspaperIcon },
  { label: 'Home Loans', Icon: OfficeBuildingIcon },
  { label: 'Commercial', Icon: ChartSquareBarIcon },
]
const DEFAULT_ACTIVE = 2 // "Credit Cards" is the highlighted tile in Figma

const CUE = { headline: 0, description: 0.2, card: 0.35, tiles: 0.5 } as const

export function ServicesSection() {
  const root = useRef<HTMLElement>(null)
  const grid = useRef<HTMLUListElement>(null)
  const [active, setActive] = useState(DEFAULT_ACTIVE)
  const activeRef = useRef(active)
  activeRef.current = active

  /*
   * Tile hover: one shared yellow highlight (the Figma "Credit Cards" surface,
   * pattern included) glides to whichever tile is hovered/focused and returns
   * to the selected tile on leave. Click / Enter selects a tile.
   * Without JS the selected tile simply carries the yellow surface itself.
   */
  useLayoutEffect(() => {
    const list = grid.current!
    const hl = list.querySelector<HTMLElement>('.sv-hl')!
    const tiles = [...list.querySelectorAll<HTMLElement>('.sv-tile')]
    list.classList.add('has-hl')
    const reduce = prefersReducedMotion()
    const place = (i: number, instant = false) => {
      const t = tiles[i]
      tiles.forEach((el, j) => el.classList.toggle('is-lit', j === i))
      gsap.to(hl, {
        x: (t.parentElement as HTMLElement).offsetLeft,
        y: (t.parentElement as HTMLElement).offsetTop,
        duration: instant || reduce ? 0 : 0.55,
        ease: 'power3.out',
        overwrite: 'auto',
      })
    }
    place(activeRef.current, true)
    const enter = (i: number) => () => place(i)
    const leave = () => place(activeRef.current)
    const offs = tiles.map((t, i) => {
      const onEnter = enter(i)
      if (canHover()) t.addEventListener('pointerenter', onEnter)
      t.addEventListener('focus', onEnter)
      return () => {
        t.removeEventListener('pointerenter', onEnter)
        t.removeEventListener('focus', onEnter)
      }
    })
    list.addEventListener('pointerleave', leave)
    list.addEventListener('focusout', leave)
    return () => {
      offs.forEach((o) => o())
      list.removeEventListener('pointerleave', leave)
      list.removeEventListener('focusout', leave)
      list.classList.remove('has-hl')
      gsap.killTweensOf(hl)
    }
  }, [])

  // Selecting a tile moves the resting position of the highlight.
  useLayoutEffect(() => {
    const list = grid.current!
    const tiles = [...list.querySelectorAll<HTMLElement>('.sv-tile')]
    const hl = list.querySelector<HTMLElement>('.sv-hl')!
    tiles.forEach((el, j) => el.classList.toggle('is-lit', j === active))
    gsap.to(hl, { x: (tiles[active].parentElement as HTMLElement).offsetLeft, y: (tiles[active].parentElement as HTMLElement).offsetTop, duration: prefersReducedMotion() ? 0 : 0.55, ease: 'power3.out', overwrite: 'auto' })
  }, [active])

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return
    const section = root.current!
    const once = createCueRunner()
    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(section)

      const lines = q('.sv-headline__text')
      gsap.set(lines, { yPercent: 105 })
      once(q('.sv-headline')[0], CUE.headline, () =>
        gsap.timeline().to(lines, { yPercent: 0, duration: 0.8, stagger: 0.12, ease: 'power4.out' }),
      )

      const desc = q('.sv-desc')[0]
      const split = SplitText.create(desc, { type: 'lines', linesClass: 'sv-desc__line' })
      gsap.set(split.lines, { y: 15, autoAlpha: 0 })
      once(desc, CUE.description, () =>
        gsap.timeline().to(split.lines, { y: 0, autoAlpha: 1, duration: 0.6, stagger: 0.06, ease: 'power3.out' }),
      )

      const card = q('.sv-card')[0]
      gsap.set(card, { clipPath: 'inset(100% 0% 0% 0% round 30px 30px 16px 16px)' })
      once(card, CUE.card, () =>
        gsap.timeline().to(card, {
          clipPath: 'inset(0% 0% 0% 0% round 30px 30px 16px 16px)',
          duration: 1.2,
          ease: 'power3.inOut',
          clearProps: 'clipPath',
        }),
      )

      const tiles = q('.sv-cell')
      const hl = q('.sv-hl')[0]
      gsap.set(tiles, { y: 24, autoAlpha: 0 })
      // The shared highlight belongs to the entrance too: hidden until the tiles
      // arrive, then it settles onto the selected tile (no "pre-hovered" state).
      gsap.set(hl, { opacity: 0, scale: 0.92 })
      once(q('.sv-grid')[0], CUE.tiles, () =>
        gsap
          .timeline()
          .to(tiles, {
            y: 0,
            autoAlpha: 1,
            duration: 0.7,
            ease: 'power3.out',
            stagger: { each: 0.08, grid: [2, 3], from: 'start' },
          })
          .to(hl, { opacity: 1, scale: 1, duration: 0.6, ease: 'power3.out' }, 0.45),
      )

      document.fonts?.ready.then(() => ScrollTrigger.refresh(true))
    }, section)
    return () => ctx.revert()
  }, [])

  return (
    <section className="sv" id="services" ref={root} aria-labelledby="sv-title">
      <div className="sv__stage">
        <h2 className="sv-headline" id="sv-title">
          <span className="sv-headline__line sv-headline__line--1">
            <span className="sv-headline__text">Choose</span>
          </span>
          <span className="sv-headline__line sv-headline__line--2">
            <span className="sv-headline__text">the Right</span>
          </span>
          <span className="sv-headline__line sv-headline__line--3">
            <span className="sv-headline__text">Services</span>
          </span>
        </h2>

        <p className="sv-desc">
          No matter how your customers want to pay, we can help you find the right solution for your
          business. No matter how your customers want to pay, we® can help you find the right
          solution for your business
        </p>

        <div className="sv-card">
          <ProductCard />
        </div>

        <ul className="sv-grid" aria-label="Services" ref={grid}>
          <li className="sv-hl" aria-hidden="true">
            <img loading="lazy" fetchPriority="low" className="sv-tile__pattern" src={tilePattern} alt="" />
          </li>
          {SERVICES.map(({ label, Icon }, i) => (
            <li key={label} className="sv-cell">
              <button
                type="button"
                className={`sv-tile${i === active ? ' is-active is-lit' : ''}`}
                aria-pressed={i === active}
                onClick={() => setActive(i)}
              >
                {i === active && <img loading="lazy" className="sv-tile__pattern sv-tile__pattern--static" src={tilePattern} alt="" aria-hidden="true" />}
                <span className="sv-tile__icon-wrap">
                  <Icon className="sv-tile__icon" />
                </span>
                <span className="sv-tile__label">{label}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
