import { useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { canHover, gsap, prefersReducedMotion, ScrollTrigger, SplitText } from '../../lib/gsap'
import { createCueRunner } from '../../lib/reveal'
import { ctaMailto, scrollToSection, STUDIO_EMAIL, STUDIO_URL } from '../../lib/contact'
import './ClosingSection.css'

/**
 * Section 06 (CTA, black) + Section 07 (Footer, white) — Figma frame 1:5288
 * (1440×1509). Both live in one stage because the footer panel (1:5414) is
 * layered over the CTA's warm gradient band (1:5289).
 *
 * Motion:
 *  - Living aurora: the four Figma blobs, split into a primary layer (ember)
 *    and a secondary layer (amber) that drift in opposite directions on
 *    16s / 20s sine yoyo loops. The warm-white blob and the footer panel stay
 *    fixed, so the band always melts into the white footer.
 *  - "Get Started Now": magnetic wrapper (±5/±4px), coral → white fill,
 *    rolling twin label, 1.04 hover scale, 0.96 press.
 *  - Footer email arrow: coral disc reveal + diagonal twin-arrow swap.
 *  - Footer links: underline left → right, coral colour, diagonal arrow nudge.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

type Status = { kind: 'idle' } | { kind: 'error'; text: string } | { kind: 'note'; text: string }

/** Footer menu: the same section anchors as the navigation. */
const MENU = [
  ['Home', 'top'],
  ['About Us', 'why'],
  ['Procedures', 'services'],
  ['Reviews', 'testimonials'],
] as const

/** Sans Brothers profiles (skill G1 order), laid out 3 columns × 2 rows. */
const STUDIO_SOCIAL = [
  ['Dribbble', 'https://dribbble.com/sansbrothers', 0, 0],
  ['Behance', 'https://www.behance.net/sansbrothers', 1, 0],
  ['Instagram', 'https://www.instagram.com/hellosansbrothers/', 2, 0],
  ['LinkedIn', 'https://www.linkedin.com/company/hello-sans-brothers/', 0, 1],
  ['Contra', 'https://contra.com/sansbrothers/work', 1, 1],
] as const

/* ---------- Icons (paths verbatim from Figma) ---------- */
/** Up arrow for "Back to top", drawn to match DiagArrow's stroke. */
const UpArrow = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 14 14" width="14" height="14" fill="none" aria-hidden="true">
    <path d="M7 11.5V2.5M7 2.5L3 6.5M7 2.5L11 6.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const DiagArrow = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="3 3 14 14" width="14" height="14" fill="none" aria-hidden="true">
    <path d="M13.6118 11.9619L13.6118 6.18716L7.83709 6.18716M13.6118 6.18716L6.18718 13.6118" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
const BigArrow = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 46 46" width="46" height="46" fill="none" aria-hidden="true">
    <path d="M11.4839 34.4516L34.4516 11.4839M34.4516 26.7957V11.4839H19.1398" stroke="currentColor" strokeWidth="2.87097" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
const Plus = () => (
  <svg viewBox="0 0 28 28" width="27" height="27" fill="none" aria-hidden="true">
    <g opacity="0.4">
      <rect x="0.42" y="0.42" width="26.26" height="26.26" rx="13.13" stroke="#6B7280" strokeWidth="0.85" />
      <path fillRule="evenodd" clipRule="evenodd" fill="#6B7280" d="M13.5547 7.62451C14.0226 7.62451 14.4019 8.00381 14.4019 8.47169V12.7076H18.6378C19.1057 12.7076 19.485 13.0869 19.485 13.5548C19.485 14.0227 19.1057 14.402 18.6378 14.402H14.4019V18.6379C14.4019 19.1058 14.0226 19.485 13.5547 19.485C13.0868 19.485 12.7075 19.1058 12.7075 18.6379V14.402H8.47163C8.00375 14.402 7.62445 14.0227 7.62445 13.5548C7.62445 13.0869 8.00375 12.7076 8.47163 12.7076L12.7075 12.7076V8.47169C12.7075 8.00381 13.0868 7.62451 13.5547 7.62451Z" />
    </g>
  </svg>
)
const TrendDownRed = () => (
  <svg viewBox="0 0 11 11" width="10" height="10" fill="none" aria-hidden="true">
    <path d="M9.14084 3.91743V7.39965H5.65862M9.14084 7.39965L5.65862 3.91743L3.91751 5.65854L1.30585 3.04688" stroke="#E12237" strokeWidth="1.04" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
const TrendUpWhite = () => (
  <svg viewBox="0 0 11 11" width="10" height="10" fill="none" aria-hidden="true">
    <path d="M9.14084 6.5291L9.14084 3.04688L5.65862 3.04688M9.14084 3.04688L5.65862 6.5291L3.91751 4.78799L1.30585 7.39965" stroke="#fff" strokeWidth="1.04" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
const Chevron = () => (
  <svg viewBox="0 0 9 9" width="8" height="8" fill="none" aria-hidden="true">
    <path d="M2.0896 3.13379L4.17893 5.22312L6.26826 3.13379" stroke="#1F293A" strokeWidth="1.04" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
const Link4 = () => (
  <svg viewBox="2 2 11 11" width="10" height="10" fill="none" aria-hidden="true">
    <path d="M5.95333 6.77923C6.13987 6.71721 6.3152 6.61196 6.46366 6.4635C6.61213 6.31503 6.71737 6.13971 6.77939 5.95316M5.95333 6.77923C5.49913 6.93023 4.97843 6.82499 4.61694 6.4635C4.10698 5.95354 4.10698 5.12673 4.61694 4.61677C5.1269 4.10681 5.9537 4.10681 6.46366 4.61677C6.82516 4.97826 6.9304 5.49897 6.77939 5.95316M5.95333 6.77923L6.974 9.84122M6.77939 5.95316L9.84139 6.97383M9.84139 6.97383C9.69038 7.42802 9.79562 7.94873 10.1571 8.31022C10.6671 8.82018 11.4939 8.82018 12.0038 8.31022C12.5138 7.80026 12.5138 6.97345 12.0038 6.4635C11.4939 5.95354 10.6671 5.95354 10.1571 6.4635C10.0086 6.61196 9.90341 6.78729 9.84139 6.97383ZM6.974 9.84122C6.78745 9.90324 6.61213 10.0085 6.46366 10.1569C5.9537 10.6669 5.9537 11.4937 6.46366 12.0037C6.97362 12.5136 7.80043 12.5136 8.31039 12.0037C8.82035 11.4937 8.82035 10.6669 8.31039 10.1569C7.9489 9.79546 7.42819 9.69021 6.974 9.84122Z" stroke="#252525" strokeWidth="0.78" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
const ChartLine = () => (
  <svg className="cf-chart__line" viewBox="0 0 235 145" width="235" height="145" fill="none" aria-hidden="true">
    <path
      d="M234.528 53.5392H232.425M0.261169 144.164V142.06M0.261169 137.852V133.645M0.261169 129.437V125.229M0.261169 121.022V116.814M0.261169 112.606V108.399M0.261169 104.191V99.9833M0.261169 95.7756V91.5679M0.261169 87.3603V83.1526M0.261169 78.9449V74.7372M0.261169 70.5295V68.4257C0.261169 67.6466 0.416223 66.9038 0.697153 66.2263M3.80746 63.116C4.48492 62.8351 5.22777 62.68 6.00683 62.68H6.92091M8.74908 62.68H9.66316H11.7133M15.8136 62.68H19.914M24.0143 62.68H28.1146M32.2149 62.68H36.3152M40.4155 62.68H44.5158M48.6162 62.68H50.6663C51.4454 62.68 52.1882 62.525 52.8657 62.244M55.976 59.1337C56.2569 58.4563 56.412 57.7134 56.412 56.9344V55.128M56.412 51.5152V47.9024M56.412 44.2896V40.6767M56.412 37.0639V35.2575C56.412 34.4785 56.567 33.7356 56.848 33.0582M59.9583 29.9479C60.6357 29.6669 61.3786 29.5119 62.1576 29.5119H64.2361M68.393 29.5119H72.5499M76.7068 29.5119H80.8637M85.0206 29.5119H89.1775M93.3344 29.5119H97.4913M101.648 29.5119H105.805M109.962 29.5119H112.04C112.82 29.5119 113.562 29.3568 114.24 29.0759M117.35 25.9656C117.631 25.2881 117.786 24.5453 117.786 23.7662V21.5463M117.786 17.1065V12.6666M117.786 8.2268V6.00689C117.786 5.22783 117.941 4.48498 118.222 3.80752M121.332 0.697213C122.01 0.416283 122.753 0.26123 123.532 0.26123H125.584M129.688 0.26123H133.792M137.896 0.26123H142M146.104 0.26123H150.208M154.312 0.26123H158.416M162.52 0.26123H166.624M170.728 0.26123H174.832M178.936 0.26123H180.988C181.767 0.26123 182.51 0.416284 183.188 0.697214M186.298 3.80752C186.579 4.48498 186.734 5.22783 186.734 6.00689V8.09623M186.734 12.2749V16.4536M186.734 20.6322V24.8109M186.734 28.9895V33.1682M186.734 37.3469V41.5255M186.734 45.7042V47.7935C186.734 48.5726 186.889 49.3154 187.17 49.9929M190.28 53.1032C190.958 53.3841 191.701 53.5392 192.48 53.5392H194.582M198.787 53.5392H202.992M207.196 53.5392H211.401M215.606 53.5392H219.811M224.016 53.5392H228.22"
      stroke="#A7A7A7"
      strokeWidth="0.52"
    />
  </svg>
)

/** Rolling label: each letter slides up and its twin rolls in from below,
 *  letter by letter (same text, twin hidden from assistive tech). */
const Roll = ({ text }: { text: string }) => {
  const chars = [...text]
  const row = (twin: boolean) =>
    chars.map((c, i) => (
      <span key={i} className={`cf-roll__c${twin ? ' cf-roll__c--twin' : ''}`} style={{ ['--i' as string]: i }}>
        {c === ' ' ? '\u00a0' : c}
      </span>
    ))
  return (
    <span className="cf-roll">
      <span className="sr-only">{text}</span>
      <span className="cf-roll__row" aria-hidden="true">{row(false)}</span>
      <span className="cf-roll__row cf-roll__row--twin" aria-hidden="true">{row(true)}</span>
    </span>
  )
}

export function ClosingSection() {
  const root = useRef<HTMLElement>(null)
  const form = useRef<HTMLFormElement>(null)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })

  /* ---------- Entrance choreography ---------- */
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return
    const el = root.current!
    const q = gsap.utils.selector(el)
    const ctx = gsap.context(() => {
      const cue = createCueRunner()
      const splits: SplitText[] = []
      const cleanup: (() => void)[] = []
      const lines = (sel: string) => {
        const s = new SplitText(q(sel), { type: 'lines', mask: 'lines' })
        splits.push(s)
        return s.lines
      }

      // CTA copy
      const headLines = q('.cf-head__line')
      gsap.set(headLines, { yPercent: 110 })
      const descLines = lines('.cf-desc')
      gsap.set(descLines, { yPercent: 110 })
      gsap.set(q('.cf-price > *, .cf-btn-wrap'), { autoAlpha: 0, y: 18 })
      cue(q('.cf-head')[0], 0, () =>
        gsap
          .timeline()
          .to(headLines, { yPercent: 0, duration: 1, ease: 'power4.out', stagger: 0.1 })
          .to(descLines, { yPercent: 0, duration: 0.8, ease: 'power3.out', stagger: 0.06 }, 0.3)
          .to(q('.cf-price > *, .cf-btn-wrap'), { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.08 }, 0.5),
      )

      // Dashboard cards — entrance, then the cards float (content stays static).
      const cards = q('.cf-card')
      gsap.set(cards, { autoAlpha: 0, y: 40 })
      const ring = q('.cf-ring__arc')[0] as unknown as SVGCircleElement
      const ringLen = ring.getTotalLength()
      gsap.set(ring, { strokeDasharray: ringLen, strokeDashoffset: ringLen })
      const bars = q('.cf-bar')
      gsap.set(bars, { scaleY: 0, transformOrigin: '50% 100%' })
      const chips = q('.cf-chip')
      gsap.set(chips, { autoAlpha: 0, y: 6 })
      gsap.set(q('.cf-chart__line'), { clipPath: 'inset(0 100% 0 0)' })
      gsap.set(q('.cf-chart__delta, .cf-chart__note, .cf-chart__dot, .cf-drop, .cf-chart__fab, .cf-income__days, .cf-legend li'), { autoAlpha: 0, y: 8 })
      const amount = q('.cf-goal__amount')[0]
      const pct = q('.cf-ring__pct')[0]
      const incomeBig = q('.cf-income__whole')[0]
      const incomeDim = q('.cf-income__frac')[0]
      const delta = q('.cf-chart__delta-num')[0]

      // Data snapshots the loop moves between (snapshot 0 = the Figma state).
      const BAR_H = [77, 112, 142, 89]
      const DATA = [
        { bars: [1, 1, 1, 1], chips: ['50', '15k', '15k', '16k'], goal: 2390, pct: 80, income: 18.1, delta: [80, 9] },
        { bars: [0.84, 1.08, 0.9, 1.2], chips: ['42', '16k', '14k', '19k'], goal: 2615, pct: 86, income: 18.42, delta: [82, 4] },
        { bars: [1.15, 0.86, 0.97, 0.94], chips: ['58', '13k', '15k', '15k'], goal: 2480, pct: 83, income: 17.95, delta: [78, 6] },
      ]
      const state = { goal: 0, pct: 0, income: 0, d0: 0, d1: 0 }
      const render = () => {
        amount.textContent = `$${Math.round(state.goal).toLocaleString('en-US')}.00`
        pct.textContent = `${Math.round(state.pct)}%`
        const inc = Math.round(state.income * 100)
        incomeBig.textContent = `$ ${Math.floor(inc / 100)},`
        incomeDim.textContent = `${String(inc % 100).padStart(2, '0')}k`
        delta.textContent = `+${Math.round(state.d0)},`
        delta.nextElementSibling!.textContent = `${Math.round(state.d1)}%`
      }
      render()
      // Chips ride the top of their bar (bar order: 1, 2, 3 = mint, 4).
      const chipOfBar = [chips[0], chips[1], chips[3], chips[2]]
      const toSnapshot = (d: (typeof DATA)[number], dur: number) => {
        const tl = gsap.timeline({ defaults: { duration: dur, ease: 'power3.inOut' } })
        tl.to(state, { goal: d.goal, pct: d.pct, income: d.income, d0: d.delta[0], d1: d.delta[1], onUpdate: render }, 0)
        tl.to(ring, { strokeDashoffset: ringLen * (1 - (d.pct / 100) * 0.975) }, 0)
        bars.forEach((b, i) => {
          tl.to(b, { scaleY: d.bars[i] }, i * 0.06)
          tl.to(chipOfBar[i], { y: BAR_H[i] * (1 - d.bars[i]) }, i * 0.06)
        })
        return tl
      }
      const startLive = () => {
        q('.cf-cards')[0].classList.add('is-live')
        // Floating cards: each card bobs on its own phase with a slight tilt,
        // and its shadow grows/softens as it rises so it reads as hovering.
        // The stacked left pair keeps a small phase lag so their 10px gap
        // never closes (max relative drift ≈ 6px).
        const [goalCard, chartCard, incomeCard] = cards
        const float = (el: HTMLElement, amp: number, rot: number, dur: number, delay: number) => [
          gsap.fromTo(el, { y: 0, rotation: -rot }, { y: -amp, rotation: rot, duration: dur, ease: 'sine.inOut', repeat: -1, yoyo: true, delay }),
          gsap.fromTo(
            el,
            { boxShadow: '0 10px 18px rgba(0,0,0,0.22)' },
            { boxShadow: '0 34px 46px rgba(0,0,0,0.12)', duration: dur, ease: 'sine.inOut', repeat: -1, yoyo: true, delay },
          ),
        ]
        const floats = [
          ...float(goalCard, 14, 0.4, 3.4, 0),
          ...float(chartCard, 14, 0.3, 3.4, 0.5),
          ...float(incomeCard, 18, 1.4, 4, 1),
        ]
        // Hover lift uses yPercent so it stacks on top of the float's y.
        cards.forEach((c) => {
          const lift = gsap.quickTo(c, 'yPercent', { duration: 0.5, ease: 'power3.out' })
          const enter = () => lift(c === incomeCard ? -2.5 : -3)
          const leave = () => lift(0)
          c.addEventListener('pointerenter', enter)
          c.addEventListener('pointerleave', leave)
          cleanup.push(() => (c.removeEventListener('pointerenter', enter), c.removeEventListener('pointerleave', leave)))
        })
        const sync = () => {
          const on = visible && !document.hidden
          ;floats.forEach((t) => (on ? t.resume() : t.pause()))
        }
        let visible = true
        const io = new IntersectionObserver(([e]) => ((visible = e.isIntersecting), sync()))
        io.observe(q('.cf-chart')[0])
        document.addEventListener('visibilitychange', sync)
        cleanup.push(() => (io.disconnect(), document.removeEventListener('visibilitychange', sync)))
      }

      cue(q('.cf-cards')[0], 0.25, () =>
        gsap
          .timeline({ onComplete: startLive })
          .to(cards, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.12 })
          .add(toSnapshot(DATA[0], 1.4), 0.35)
          .to(q('.cf-drop, .cf-chart__fab, .cf-income__days'), { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power3.out', stagger: 0.05 }, 0.4)
          .to(q('.cf-chart__line'), { clipPath: 'inset(0 0% 0 0)', duration: 1.2, ease: 'power2.inOut' }, 0.6)
          .to(q('.cf-chart__delta, .cf-chart__note, .cf-chart__dot'), { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power3.out', stagger: 0.06 }, 1)
          .to(chips, { autoAlpha: 1, duration: 0.5, ease: 'power3.out', stagger: 0.06 }, 0.9)
          .to(q('.cf-legend li'), { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power3.out', stagger: 0.06 }, 0.9),
      )

      // Footer: no per-block entrances. The whole footer is revealed from
      // beneath the CTA (curtain reveal, see the pin effect below), so its
      // content is already in place when it is uncovered.

      return () => (splits.forEach((s) => s.revert()), cleanup.forEach((f) => f()))
    }, el)
    return () => ctx.revert()
  }, [])

  /* ---------- Footer curtain reveal ---------- */
  // When the footer fits the viewport it is pinned (position: fixed) inside
  // its clipped slot, so the CTA slides up and uncovers it bottom-first.
  // Taller than the viewport (phones, short laptop windows) it cannot be
  // pinned without hiding its top, so it trails the scroll instead (parallax).
  useLayoutEffect(() => {
    const el = root.current!
    const slot = el.querySelector('.cf-foot') as HTMLElement
    const layer = el.querySelector('.cf-foot__layer') as HTMLElement
    const reduce = prefersReducedMotion()
    let tween: gsap.core.Tween | null = null
    let last = ''
    const setup = () => {
      const vh = window.innerHeight
      const fits = slot.offsetHeight <= vh
      const mode = reduce ? 'static' : fits ? 'pin' : `px${Math.round(vh / 50)}`
      if (mode === last) return
      last = mode
      tween?.scrollTrigger?.kill()
      tween?.kill()
      tween = null
      gsap.set(layer, { clearProps: 'transform' })
      el.classList.toggle('cf--pin', mode === 'pin')
      if (mode.startsWith('px')) {
        tween = gsap.fromTo(
          layer,
          { y: -vh * 0.4 },
          { y: 0, ease: 'none', scrollTrigger: { trigger: slot, start: 'top bottom', end: 'bottom bottom', scrub: true } },
        )
      }
      ScrollTrigger.refresh()
    }
    setup()
    const ro = new ResizeObserver(setup)
    ro.observe(slot)
    window.addEventListener('resize', setup)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', setup)
      tween?.scrollTrigger?.kill()
      tween?.kill()
      el.classList.remove('cf--pin')
    }
  }, [])

  /* ---------- Footer motion (no new content, existing elements only) ---------- */
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return
    const el = root.current!
    const slot = el.querySelector('.cf-foot') as HTMLElement
    const q = gsap.utils.selector(el)
    const cleanup: (() => void)[] = []
    const ctx = gsap.context(() => {
      const m = document.documentElement.dataset.bp === 'm' ? 0.5 : 1
      // 1. Depth while the curtain lifts: blocks nearer the top of the footer
      //    are uncovered last, so they start further away and settle exactly
      //    when the footer is fully on screen.
      const settle = (targets: Element[] | Element, from: gsap.TweenVars) =>
        gsap.fromTo(targets, from, {
          x: 0, y: 0, autoAlpha: 1, ease: 'none',
          scrollTrigger: { trigger: slot, start: 'top bottom', end: 'bottom bottom', scrub: 0.6 },
        })
      settle(q('.cf-talk__mask--1'), { x: -70 * m, y: 90 * m })
      settle(q('.cf-talk__mask--2'), { x: 90 * m, y: 90 * m })
      settle(q('.cf-email'), { y: 80 * m, autoAlpha: 0.2 })
      // Links cascade in one by one (column by column) as the curtain lifts.
      const cascade = [
        ...q('.cf-social .cf-block__title, .cf-social .cf-link'),
        ...q('.cf-col').flatMap((c) => [c.querySelector('.cf-col__title')!, ...c.querySelectorAll('li')]),
      ]
      settle(cascade, { y: 70 * m, autoAlpha: 0, stagger: 0.03 })
      settle(q('.cf-address .cf-block__title, .cf-address__text, .cf-address__note'), { y: 50 * m, autoAlpha: 0, stagger: 0.05 })
      settle(q('.cf-copy, .cf-logo, .cf-top'), { y: 24 * m, autoAlpha: 0.4 })

      // 2. The orange hover line under the email field passes through once
      //    as it is uncovered; the arrow pops in near the end.
      const rule = q('.cf-email__rule')[0] as HTMLElement
      // line's resting offset inside the footer layer (stage px: rule top − footer top)
      const ruleOffset = () => {
        const k = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--k')) || 1
        return (document.documentElement.dataset.bp === 'm' ? 872 - 640 : 916 - 739) * k
      }
      // Each time the line is uncovered it plays one pass, like a hover:
      // runs in from the left and leaves to the right.
      const pass = () => {
        rule.classList.remove('is-pass')
        void rule.offsetWidth // restart the CSS animation
        rule.classList.add('is-pass')
      }
      // drop the class afterwards so the hover line works normally again
      const done = () => rule.classList.remove('is-pass')
      rule.addEventListener('animationend', done)
      cleanup.push(() => rule.removeEventListener('animationend', done))
      ScrollTrigger.create({
        trigger: slot,
        // fire when the line itself is uncovered
        start: () => `top+=${Math.round(slot.offsetHeight - ruleOffset() + 40)} bottom`,
        invalidateOnRefresh: true,
        onEnter: pass,
      })
      ScrollTrigger.create({
        trigger: slot,
        start: 'clamp(bottom-=140 bottom)',
        once: true,
        onEnter: () => {
          gsap.fromTo(q('.cf-email__go'), { rotation: -90, scale: 0.6 }, { rotation: 0, scale: 1, duration: 0.9, ease: 'back.out(1.8)', delay: 0.3 })
        },
      })

      // 3. "Let's Talk Together": a letter wave on hover.
      const split = SplitText.create(q('.cf-talk__line'), { type: 'chars', charsClass: 'cf-talk__char' })
      cleanup.push(() => split.revert())
      if (canHover()) {
        const talk = q('.cf-talk')[0] as HTMLElement
        const wave = () =>
          gsap.timeline({ overwrite: 'auto' })
            .to(split.chars, { yPercent: -18, color: '#FC5A40', duration: 0.28, ease: 'power2.out', stagger: 0.025 })
            .to(split.chars, { yPercent: 0, color: '', duration: 0.5, ease: 'power3.out', stagger: 0.025 }, 0.22)
        talk.addEventListener('pointerenter', wave)
        cleanup.push(() => talk.removeEventListener('pointerenter', wave))
      }

      // 4. Logo ring spins with scroll speed and settles upright; hover gives
      //    it one full turn.
      const ring = q('.cf-logo svg')[0]
      const spin = gsap.quickTo(ring, 'rotation', { duration: 0.8, ease: 'power3.out' })
      let angle = 0
      // When scrolling stops, the ring finishes its turn and rests upright.
      const rest = gsap.delayedCall(0.18, () => ((angle = Math.round(angle / 360) * 360), spin(angle))).pause()
      ScrollTrigger.create({
        trigger: slot,
        start: 'top bottom',
        end: 'bottom bottom',
        onUpdate: (self) => {
          angle += gsap.utils.clamp(-40, 40, self.getVelocity() / 60)
          spin(angle)
          rest.restart(true)
        },
      })
      if (canHover()) {
        const logo = q('.cf-logo')[0] as HTMLElement
        const turn = () => ((angle = Math.round(angle / 360) * 360 + 360), spin(angle))
        logo.addEventListener('pointerenter', turn)
        cleanup.push(() => logo.removeEventListener('pointerenter', turn))
      }
    }, el)
    return () => (cleanup.forEach((f) => f()), ctx.revert())
  }, [])

  /* ---------- Living aurora (CTA band) ---------- */
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return
    const el = root.current!
    const ctx = gsap.context(() => {
      const primary = gsap.fromTo(
        '.cf-aurora__layer--primary',
        { xPercent: -8, yPercent: 5, rotation: -4, scale: 1.05 },
        { xPercent: 8, yPercent: -5, rotation: 4, scale: 1.15, duration: 16, ease: 'sine.inOut', repeat: -1, yoyo: true },
      ).progress(0.5)
      // Secondary drifts the opposite way, slower, so the two never sync.
      const secondary = gsap.fromTo(
        '.cf-aurora__layer--secondary',
        { xPercent: 6, yPercent: -4, rotation: 3, scale: 1.12 },
        { xPercent: -6, yPercent: 4, rotation: -3, scale: 1.05, duration: 20, ease: 'sine.inOut', repeat: -1, yoyo: true },
      ).progress(0.5)
      // Inner blobs breathe a little on their own (organic light distribution).
      const breathe = gsap.utils.toArray<HTMLElement>('.cf-aurora__blob--breathe').map((b, i) =>
        gsap.fromTo(
          b,
          { xPercent: i % 2 ? 4 : -4, scaleX: 0.96 },
          { xPercent: i % 2 ? -4 : 4, scaleX: 1.06, duration: 11 + i * 2.5, ease: 'sine.inOut', repeat: -1, yoyo: true },
        ).progress(0.3 + i * 0.2),
      )
      const loops = [primary, secondary, ...breathe]

      let visible = true
      const sync = () => loops.forEach((t) => (visible && !document.hidden ? t.resume() : t.pause()))
      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting
        sync()
      })
      io.observe(el.querySelector('.cf-aurora')!)
      document.addEventListener('visibilitychange', sync)
      return () => {
        io.disconnect()
        document.removeEventListener('visibilitychange', sync)
      }
    }, el)
    return () => ctx.revert()
  }, [])

  /* ---------- Get Started Now: magnetic + press ---------- */
  useLayoutEffect(() => {
    const wrap = root.current!.querySelector('.cf-btn-wrap') as HTMLElement
    const btn = wrap.querySelector('.cf-btn') as HTMLElement
    // GSAP owns the magnet layer's transform; CSS owns the button's hover scale.
    const mag = wrap.querySelector('.cf-btn-mag') as HTMLElement
    const reduce = prefersReducedMotion()
    const offs: (() => void)[] = []
    const on = <K extends keyof HTMLElementEventMap>(t: HTMLElement, ev: K, fn: (e: HTMLElementEventMap[K]) => void) => {
      t.addEventListener(ev, fn as EventListener)
      offs.push(() => t.removeEventListener(ev, fn as EventListener))
    }
    if (!reduce && canHover()) {
      const xTo = gsap.quickTo(mag, 'x', { duration: 0.3, ease: 'power3.out' })
      const yTo = gsap.quickTo(mag, 'y', { duration: 0.3, ease: 'power3.out' })
      // The fixed wrapper receives the pointer, so the moving button never flickers.
      on(wrap, 'pointermove', (e) => {
        const r = wrap.getBoundingClientRect()
        xTo(gsap.utils.clamp(-1, 1, ((e.clientX - r.left) / r.width - 0.5) * 2) * 5)
        yTo(gsap.utils.clamp(-1, 1, ((e.clientY - r.top) / r.height - 0.5) * 2) * 4)
      })
      on(wrap, 'pointerleave', () => {
        xTo(0)
        yTo(0)
      })
    }
    if (!reduce) {
      const press = () => gsap.to(mag, { scale: 0.96, duration: 0.12, ease: 'power3.out', overwrite: 'auto' })
      const release = () => gsap.to(mag, { scale: 1, duration: 0.25, ease: 'power3.out', overwrite: 'auto', clearProps: 'scale' })
      on(btn, 'pointerdown', press)
      on(btn, 'pointerup', release)
      on(btn, 'pointerleave', release)
      on(btn, 'keydown', (e) => (e.key === 'Enter' || e.key === ' ') && !e.repeat && press())
      on(btn, 'keyup', release)
    }
    return () => {
      offs.forEach((f) => f())
      gsap.killTweensOf(mag)
      gsap.set(mag, { clearProps: 'transform' })
    }
  }, [])

  /* ---------- Email arrow press ---------- */
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return
    const b = root.current!.querySelector('.cf-email__go') as HTMLElement
    const down = () => gsap.to(b, { scale: 0.9, duration: 0.12, ease: 'power3.out', overwrite: 'auto' })
    const up = () => gsap.to(b, { scale: 1, duration: 0.25, ease: 'power3.out', overwrite: 'auto' })
    b.addEventListener('pointerdown', down)
    b.addEventListener('pointerup', up)
    b.addEventListener('pointerleave', up)
    return () => {
      b.removeEventListener('pointerdown', down)
      b.removeEventListener('pointerup', up)
      b.removeEventListener('pointerleave', up)
      gsap.killTweensOf(b)
    }
  }, [])

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const value = String(new FormData(e.currentTarget).get('email') ?? '').trim()
    if (!EMAIL_RE.test(value)) {
      setStatus({ kind: 'error', text: value ? 'Please enter a valid email address.' : 'Please enter your email address.' })
      if (!prefersReducedMotion()) {
        gsap.fromTo(form.current, { x: 0 }, { x: 0, duration: 0.4, ease: 'none', keyframes: { x: [0, -6, 5, -3, 2, 0] } })
      }
      return
    }
    // No backend is connected: never claim the address was registered.
    setStatus({ kind: 'note', text: 'Sign-up isn’t live yet — your email was not stored.' })
  }

  return (
    <section className="cf" ref={root} aria-labelledby="cf-title">
      <div className="cf__bg" aria-hidden="true" />

      {/* Living aurora — Figma Group 1171275209 (frame y 623–1328) */}
      <div className="cf-aurora" aria-hidden="true">
        <div className="cf-aurora__layer cf-aurora__layer--primary">
          <div className="cf-aurora__blob cf-aurora__blob--ember" />
          <div className="cf-aurora__blob cf-aurora__blob--ember-left cf-aurora__blob--breathe" />
        </div>
        <div className="cf-aurora__layer cf-aurora__layer--secondary">
          <div className="cf-aurora__blob cf-aurora__blob--amber cf-aurora__blob--breathe" />
        </div>
        {/* fixed warm-white transition layer */}
        <div className="cf-aurora__blob cf-aurora__blob--white" />
      </div>


      <div className="cf__stage">
        {/* ================= Section 06 — CTA ================= */}
        <h2 className="cf-head" id="cf-title">
          <span className="cf-head__mask cf-head__mask--1">
            <span className="cf-head__line">Take control</span>
          </span>
          <span className="cf-head__mask cf-head__mask--2">
            <span className="cf-head__line">your money</span>
          </span>
        </h2>
        <p className="cf-desc">
          Our comprehensive SaaS solutions are tailored to streamline your operations and drive maximum revenue for your business.
        </p>

        <div className="cf-price">
          <span className="cf-price__label">Starts</span>
          <span className="cf-price__value">
            $1.5/<small>Month</small>
          </span>
        </div>
        <span className="cf-price__rule" aria-hidden="true" />

        <div className="cf-btn-wrap">
          <span className="cf-btn-mag">
          <a className="cf-btn" href={ctaMailto('Get Started Now')}>
            <span className="cf-btn__roll">
              <span className="cf-btn__text">Get Started Now</span>
              <span className="cf-btn__text cf-btn__text--twin" aria-hidden="true">
                Get Started Now
              </span>
            </span>
          </a>
          </span>
        </div>

        {/* Dashboard cards */}
        <div className="cf-cards" aria-hidden="true">
          <div className="cf-card cf-goal">
            <p className="cf-goal__title">Saving Goal</p>
            <p className="cf-goal__date">Data from mon 20-Aug 27 2024</p>
            <p className="cf-goal__amount">$2,390.00</p>
            <p className="cf-goal__of">Of $5,000</p>
            <span className="cf-goal__plus">
              <Plus />
            </span>
            <div className="cf-ring">
              <svg viewBox="0 0 61 61" width="61" height="61">
                <circle className="cf-ring__arc" cx="30.5" cy="30.5" r="28.8" fill="none" stroke="#00BF8E" strokeWidth="3.4" strokeLinecap="round" transform="rotate(-90 30.5 30.5)" strokeDasharray="181" strokeDashoffset="39.8" />
              </svg>
              <span className="cf-ring__pct">80%</span>
            </div>
          </div>

          <div className="cf-card cf-chart">
            <span className="cf-drop cf-drop--month">
              Sort by Month <Chevron />
            </span>
            <span className="cf-drop cf-drop--src">All Sources</span>
            <span className="cf-chart__fab">
              <Link4 />
            </span>
            <ChartLine />
            <span className="cf-chart__dot" />
            <p className="cf-chart__delta">
              <span className="cf-chart__delta-num">+80,</span>
              <span className="cf-chart__delta-dim">9%</span>
            </p>
            <p className="cf-chart__note">Better than last month</p>
            <span className="cf-bar cf-bar--1" />
            <span className="cf-bar cf-bar--2" />
            <span className="cf-bar cf-bar--3" />
            <span className="cf-bar cf-bar--4" />
            <span className="cf-chip cf-chip--1">
              <span className="cf-chip__mask"><span className="cf-chip__v">50</span></span> <TrendDownRed />
            </span>
            <span className="cf-chip cf-chip--2">
              <span className="cf-chip__mask"><span className="cf-chip__v">15k</span></span> <TrendDownRed />
            </span>
            <span className="cf-chip cf-chip--3">
              <span className="cf-chip__mask"><span className="cf-chip__v">16k</span></span> <TrendDownRed />
            </span>
            <span className="cf-chip cf-chip--4">
              <span className="cf-chip__mask"><span className="cf-chip__v">15k</span></span> <TrendUpWhite />
            </span>
          </div>

          <div className="cf-card cf-income">
            <p className="cf-income__title">Income Sources</p>
            <span className="cf-income__days">29 Days</span>
            <p className="cf-income__amount">
              <span className="cf-income__whole">$ 18,</span>
              <span className="cf-income__frac">10k</span>
            </p>
            <p className="cf-income__sub">Income Sources Statistic in a month</p>
            <ul className="cf-legend">
              <li style={{ left: 0, top: 0 }}><i style={{ background: '#252525' }} />Salary</li>
              <li style={{ left: 0, top: 27 }}><i style={{ background: '#bde8e3' }} />Finance</li>
              <li style={{ left: 73, top: 0 }}><i style={{ background: '#ebd5f6' }} />Bonus</li>
              <li style={{ left: 73, top: 27 }}><i style={{ background: '#86bdfe' }} />Income</li>
            </ul>
          </div>
        </div>

      </div>

      {/* Section 07 — Footer. The slot clips the layer; while the layer fits
          the viewport it is pinned to the viewport bottom (.cf--pin), so the
          CTA scrolls away and uncovers the footer from the bottom up. */}
      <div className="cf-foot">
        <div className="cf-foot__layer">
          <div className="cf__panel" aria-hidden="true" />
          <div className="cf__divider" aria-hidden="true" />
          <div className="cf-foot__stage">
            {/* ================= Section 07 — Footer ================= */}
            <h2 className="cf-talk">
              <span className="cf-talk__mask cf-talk__mask--1">
                <span className="cf-talk__line">Let’s Talk</span>
              </span>
              <span className="cf-talk__mask cf-talk__mask--2">
                <span className="cf-talk__line">Together</span>
              </span>
            </h2>

            <form className={`cf-email${status.kind === 'error' ? ' has-error' : ''}`} ref={form} noValidate onSubmit={onSubmit} aria-describedby="cf-email-status">
              <label htmlFor="cf-email-input" className="sr-only">
                Email address
              </label>
              <input
                id="cf-email-input"
                className="cf-email__input"
                type="email"
                name="email"
                autoComplete="email"
                inputMode="email"
                placeholder="Enter Your Email"
                aria-invalid={status.kind === 'error'}
                onInput={() => status.kind !== 'idle' && setStatus({ kind: 'idle' })}
              />
              <button type="submit" className="cf-email__go" aria-label="Submit email">
                <span className="cf-email__disc" aria-hidden="true" />
                <span className="cf-email__icons" aria-hidden="true">
                  <BigArrow className="cf-email__icon" />
                  <BigArrow className="cf-email__icon cf-email__icon--twin" />
                </span>
              </button>
              <span className="cf-email__rule" aria-hidden="true" />
              <p id="cf-email-status" className={`cf-email__status cf-email__status--${status.kind}`} role="status" aria-live="polite">
                {status.kind !== 'idle' ? status.text : ''}
              </p>
            </form>

            <nav className="cf-links" aria-label="Footer">
              <div className="cf-block cf-social">
                <h3 className="cf-block__title">Follow Sans Brothers</h3>
                {STUDIO_SOCIAL.map(([name, url, ci, ri]) => (
                  <a key={name} href={url} target="_blank" rel="noreferrer" className="cf-link cf-link--arrow" style={{ left: [0, 125, 237][ci], top: 60 + ri * 33 }}>
                    <span className="cf-link__label"><Roll text={name} /></span>
                    <span className="cf-link__arrow">
                      <DiagArrow />
                      <DiagArrow className="cf-link__arrow-twin" />
                    </span>
                  </a>
                ))}
              </div>
              <div className="cf-block cf-address">
                <h3 className="cf-block__title">Business enquiry</h3>
                <p className="cf-address__text">
                  <a className="cf-link" href={`mailto:${STUDIO_EMAIL}`}>
                    <span className="cf-link__label"><Roll text={STUDIO_EMAIL} /></span>
                  </a>
                </p>
                <p className="cf-address__note">
                  A concept project by{' '}
                  <a className="cf-link" href={STUDIO_URL} target="_blank" rel="noreferrer">
                    <span className="cf-link__label">Sans Brothers</span>
                  </a>
                  . Finestra is a concept project and is not for sale. All app data and figures are simulated.
                </p>
              </div>
              <div className="cf-block cf-col cf-menu">
                <h3 className="cf-col__title">Menu</h3>
                <ul>
                  {MENU.map(([label, id]) => (
                    <li key={id}>
                      <a
                        href={`#${id}`}
                        className="cf-link cf-link--muted"
                        onClick={(e) => {
                          if (scrollToSection(id, prefersReducedMotion())) e.preventDefault()
                        }}
                      >
                        <span className="cf-link__label"><Roll text={label} /></span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </nav>

            <div className="cf-bottom">
              <p className="cf-copy">©Finestra x Sans Brothers</p>
              <a href="#top" className="cf-logo" aria-label="Finestra home" onClick={(e) => { if (scrollToSection('top', prefersReducedMotion())) e.preventDefault() }}>
                <svg viewBox="0 0 70 56" width="70" height="56" fill="none" aria-hidden="true">
                  <circle cx="34.833" cy="27.867" r="21.7" fill="white" />
                  <path d="M69.666 27.8668C69.666 20.4761 66.73 13.388 61.504 8.16199C56.2779 2.93596 49.1899 9.69178e-07 41.7992 0C34.4085 -9.69175e-07 27.3205 2.93596 22.0945 8.16199C16.8684 13.388 13.9324 20.4761 13.9324 27.8668H22.6409C25.5266 27.8668 27.7771 25.4485 28.8341 22.7633C29.5281 21.0003 30.5811 19.3801 31.9467 18.0143C34.5598 15.4014 38.1039 13.9334 41.7992 13.9334C45.4946 13.9334 49.0386 15.4014 51.6517 18.0143C54.2647 20.6274 55.7325 24.1715 55.7325 27.8668H69.666Z" fill="#FC5A40" />
                  <path d="M53.6116 38.5308C55.0121 35.1498 55.733 31.5261 55.733 27.8667H69.6648C69.6648 43.2571 57.1884 55.7333 41.798 55.7333C39.3878 55.7333 37.0489 55.4274 34.8185 54.8522C36.0805 54.5271 37.3209 54.113 38.5302 53.6122C41.9112 52.2117 44.9832 50.1591 47.5709 47.5714C50.1586 44.9837 52.2113 41.9117 53.6116 38.5308Z" fill="#FC5A40" />
                  <path d="M0 27.8667C-5.23526e-07 31.5263 0.720795 35.15 2.12123 38.5309C3.52167 41.9119 5.57431 44.9839 8.16199 47.5716C10.7496 50.1591 13.8217 52.2119 17.2026 53.6123C20.5835 55.0128 24.2072 55.7335 27.8668 55.7335C31.5262 55.7335 35.1499 55.0128 38.5309 53.6123C41.9119 52.2119 44.9839 50.1591 47.5715 47.5716C50.1592 44.9839 52.2118 41.9119 53.6123 38.5309C55.0127 35.15 55.7336 31.5263 55.7336 27.8667H47.0251C44.1394 27.8667 41.8889 30.285 40.8319 32.9701C40.8019 33.0466 40.771 33.1227 40.7395 33.1989C40.0393 34.8893 39.013 36.4254 37.7191 37.7192C36.4253 39.0129 34.8892 40.0394 33.1988 40.7396C31.5084 41.4398 29.6966 41.8002 27.8668 41.8002C26.037 41.8002 24.2252 41.4398 22.5348 40.7396C20.8442 40.0394 19.3083 39.0129 18.0143 37.7192C16.7205 36.4254 15.6942 34.8893 14.994 33.1989C14.2938 31.5083 13.9334 29.6965 13.9334 27.8667H0Z" fill="#FC5A40" />
                  <path d="M0.00402832 27.8668C0.00402832 12.4763 12.4804 0 27.8707 0C30.2803 0 32.6185 0.305828 34.8487 0.88081C30.0633 2.11357 25.6489 4.60836 22.0951 8.16201C16.8691 13.388 13.9332 20.4761 13.9332 27.8668H0.00402832Z" fill="#FC5A40" />
                </svg>
                <span>Finestra</span>
              </a>
              <a
                href="#top"
                className="cf-link cf-top"
                onClick={(e) => {
                  if (scrollToSection('top', prefersReducedMotion())) e.preventDefault()
                }}
              >
                <span className="cf-link__label"><Roll text="Back to top" /></span>
                <span className="cf-link__arrow cf-top__arrow">
                  <UpArrow />
                  <UpArrow className="cf-link__arrow-twin" />
                </span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
