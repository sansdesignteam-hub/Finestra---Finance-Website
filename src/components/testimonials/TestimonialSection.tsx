import { useLayoutEffect, useRef } from 'react'
import { canHover, Flip, gsap, prefersReducedMotion, ScrollTrigger, SplitText } from '../../lib/gsap'
import { createCueRunner } from '../../lib/reveal'
import { TESTIMONIALS } from './data'
import './TestimonialSection.css'

/**
 * Section 05 — "Client About Our Work" (Figma 1:5248, 1440×884).
 *
 * Morphing testimonial carousel. Every card is one persistent element whose
 * role (prev | active | next | hidden) is a data attribute; CSS defines the
 * geometry of each role from Figma and GSAP Flip morphs between them.
 *
 * One controller owns: active index, direction, busy flag, a single
 * cancellable autoplay timer (gsap.delayedCall, re-armed after each completed
 * transition), temporary pause reasons, the explicit user pause and drag state.
 * Autoplay, arrows, preview-card clicks, drag/swipe and keys all call `go()`.
 */

type Role = 'prev' | 'active' | 'next' | 'hidden'
type PauseReason = 'hover' | 'focus' | 'drag' | 'offscreen' | 'hidden-tab'

const N = TESTIMONIALS.length
const AUTOPLAY_S = 4 // reading time after each completed transition
const MORPH_S = 0.8
const DRAG_THRESHOLD = 60
const pad = (i: number) => String(i + 1).padStart(2, '0')

const roleOf = (i: number, active: number): Role => {
  const d = (i - active + N) % N
  if (d === 0) return 'active'
  if (d === 1) return 'next'
  if (d === N - 1) return 'prev'
  return 'hidden'
}
const isMorphPair = (a: Role, b: Role) =>
  a !== 'hidden' && b !== 'hidden' && !((a === 'prev' && b === 'next') || (a === 'next' && b === 'prev'))

const ArrowLeft = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M3.21922 12.5303L9.96922 19.2803C10.11 19.421 10.3008 19.5001 10.4998 19.5001C10.6989 19.5001 10.8897 19.421 11.0305 19.2803C11.1712 19.1396 11.2503 18.9487 11.2503 18.7497C11.2503 18.5507 11.1712 18.3598 11.0305 18.2191L5.56016 12.7497H20.2498C20.4488 12.7497 20.6395 12.6707 20.7802 12.53C20.9208 12.3894 20.9998 12.1986 20.9998 11.9997C20.9998 11.8008 20.9208 11.61 20.7802 11.4694C20.6395 11.3287 20.4488 11.2497 20.2498 11.2497H5.56016L11.0305 5.78031C11.1712 5.63958 11.2503 5.44871 11.2503 5.24968C11.2503 5.05066 11.1712 4.85979 11.0305 4.71906C10.8897 4.57833 10.6989 4.49927 10.4998 4.49927C10.3008 4.49927 10.11 4.57833 9.96922 4.71906L3.21922 11.4691C3.14949 11.5387 3.09417 11.6214 3.05643 11.7125C3.01868 11.8035 2.99926 11.9011 2.99926 11.9997C2.99926 12.0982 3.01868 12.1958 3.05643 12.2869C3.09417 12.3779 3.14949 12.4607 3.21922 12.5303Z" />
  </svg>
)
const ArrowRight = () => (
  <svg width="21" height="21" viewBox="0 0 21 21" fill="currentColor" aria-hidden="true">
    <path d="M18.183 10.9642L12.2768 16.8704C12.1537 16.9936 11.9866 17.0627 11.8125 17.0627C11.6384 17.0627 11.4713 16.9936 11.3482 16.8704C11.2251 16.7473 11.1559 16.5803 11.1559 16.4061C11.1559 16.232 11.2251 16.065 11.3482 15.9418L16.1347 11.1561H3.28125C3.1072 11.1561 2.94028 11.087 2.81721 10.9639C2.69414 10.8408 2.625 10.6739 2.625 10.4999C2.625 10.3258 2.69414 10.1589 2.81721 10.0358C2.94028 9.91277 3.1072 9.84363 3.28125 9.84363H16.1347L11.3482 5.05792C11.2251 4.93478 11.1559 4.76777 11.1559 4.59363C11.1559 4.41948 11.2251 4.25247 11.3482 4.12933C11.4713 4.00619 11.6384 3.93701 11.8125 3.93701C11.9866 3.93701 12.1537 4.00619 12.2768 4.12933L18.183 10.0356C18.2441 10.0965 18.2925 10.1689 18.3255 10.2486C18.3585 10.3282 18.3755 10.4136 18.3755 10.4999C18.3755 10.5861 18.3585 10.6715 18.3255 10.7512C18.2925 10.8308 18.2441 10.9032 18.183 10.9642Z" />
  </svg>
)

export function TestimonialSection() {
  const root = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const section = root.current!
    const reduce = prefersReducedMotion()
    const q = gsap.utils.selector(section)
    const cards = q('.tc') as HTMLElement[]
    const carousel = q('.tm-carousel')[0] as HTMLElement
    const track = q('.tm-track')[0] as HTMLElement
    const panel = q('.tp')[0] as HTMLElement
    const quoteEl = q('.tp__quote')[0] as HTMLElement
    const mark = q('.tp__mark')[0] as HTMLElement
    const indexEl = q('.tp__index')[0] as HTMLElement
    const live = q('.tm-live')[0] as HTMLElement

    /* ---------------- controller state ---------------- */
    let active = 0
    let busy = false
    let started = false
    const userPaused = reduce // autoplay off by default with reduced motion
    let timer: gsap.core.Tween | null = null
    let current: gsap.core.Timeline | null = null
    const pauses = new Set<PauseReason>()
    let split: SplitText | null = null

    const splitQuote = () => {
      split?.revert()
      split = SplitText.create(quoteEl, { type: 'lines', mask: 'lines', linesClass: 'tp__line' })
      return split.lines
    }

    const applyRole = (el: HTMLElement, role: Role) => {
      el.dataset.role = role
      const interactive = role === 'prev' || role === 'next'
      el.tabIndex = interactive ? 0 : -1
      el.setAttribute('aria-hidden', role === 'hidden' ? 'true' : 'false')
      if (interactive) {
        el.setAttribute('role', 'button')
        el.setAttribute('aria-label', `${role === 'prev' ? 'Previous' : 'Next'} testimonial: ${el.dataset.name}`)
      } else {
        el.removeAttribute('role')
        el.removeAttribute('aria-label')
      }
    }

    const syncLive = () => {
      // Announce changes only when the user drives the carousel.
      live.setAttribute('aria-live', userPaused || pauses.size ? 'polite' : 'off')
    }

    const schedule = () => {
      timer?.kill()
      timer = null
      syncLive()
      if (!started || busy || userPaused || pauses.size) return
      timer = gsap.delayedCall(AUTOPLAY_S, () => go(1))
    }
    const pause = (r: PauseReason) => {
      pauses.add(r)
      timer?.kill()
      timer = null
      syncLive()
    }
    // Clearing the last reason grants a fresh, full reading interval.
    const release = (r: PauseReason) => {
      if (pauses.delete(r)) schedule()
    }

    /* ---------------- the one shared transition ---------------- */
    function go(dir: 1 | -1) {
      if (busy) return false
      busy = true
      timer?.kill()
      timer = null

      const from = active
      const to = (from + dir + N) % N
      const t = TESTIMONIALS[to]
      const before = cards.map((_, i) => roleOf(i, from))
      const after = cards.map((_, i) => roleOf(i, to))
      const morph = cards.filter((_, i) => isMorphPair(before[i], after[i]))
      const others = cards.filter((_, i) => !isMorphPair(before[i], after[i]) && before[i] !== after[i])
      const parts = (els: HTMLElement[]) =>
        els.flatMap((c) => [c, ...c.querySelectorAll<HTMLElement>('.tc__photo, .tc__shade, .tc__meta, .tc__tag')])

      const tl = gsap.timeline({
        defaults: { overwrite: 'auto' },
        onComplete: () => {
          busy = false
          current = null
          release('drag')
          schedule()
        },
      })
      current = tl

      // 0.00 — old quote exits through its line masks; mark + panel fold away.
      tl.to(split?.lines ?? [], { yPercent: -105 * dir, duration: 0.25, stagger: 0.02, ease: 'power3.in' }, 0)
        .to(mark, { autoAlpha: 0, scale: 0.85, duration: 0.2, ease: 'power3.in' }, 0)
        .to(panel, { clipPath: 'inset(0% 86% 0% 0% round 24px)', duration: 0.4, ease: 'power3.inOut' }, 0.05)

      // 0.10 — shared-element morph (card, portrait, shade, meta, tag) via Flip.
      const state = Flip.getState(parts(morph), { props: 'borderRadius,backgroundColor,opacity' })
      morph.forEach((c) => applyRole(c, after[cards.indexOf(c)]))
      tl.add(
        Flip.from(state, {
          duration: MORPH_S,
          ease: 'power3.inOut',
          scale: false,
          nested: true,
          props: 'borderRadius,backgroundColor,opacity',
        }),
        0.1,
      )

      // Recycled cards: leave through the off-canvas staging lane, re-enter on the far side.
      others.forEach((c) => {
        const i = cards.indexOf(c)
        const outX = (before[i] === 'prev' ? -1 : 1) * 160
        tl.to(c, { x: outX, autoAlpha: 0, duration: 0.4, ease: 'power3.in' }, 0.1)
          .call(() => applyRole(c, after[i]), [], 0.52)
          .fromTo(
            c,
            { x: (after[i] === 'prev' ? -1 : 1) * 180, autoAlpha: 0 },
            { x: 0, autoAlpha: after[i] === 'hidden' ? 0 : 1, duration: 0.6, ease: 'power3.out', clearProps: 'transform' },
            0.55,
          )
      })

      // 0.60 — swap content while hidden.
      tl.call(
        () => {
          split?.revert()
          quoteEl.textContent = t.quote
          const lines = splitQuote()
          gsap.set(lines, { yPercent: 105 * dir })
          live.textContent = `${pad(to)}: ${t.name}, ${t.role}. ${t.quote}`
        },
        [],
        0.6,
      )
        // 0.55 — white panel opens again behind the new portrait.
        .to(panel, { clipPath: 'inset(0% 0% 0% 0% round 24px)', duration: 0.5, ease: 'power3.out', clearProps: 'clipPath' }, 0.55)
        // 0.65 — quote mark + index roll.
        .fromTo(mark, { scale: 0.6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.4, ease: 'power3.out' }, 0.65)
        .to(indexEl, { yPercent: -110 * dir, duration: 0.2, ease: 'power2.in' }, 0.65)
        .call(() => void (indexEl.textContent = pad(to)), [], 0.85)
        .fromTo(indexEl, { yPercent: 110 * dir }, { yPercent: 0, duration: 0.2, ease: 'power2.out' }, 0.85)
        // 0.70 — new quote reveal (ends ≈1.2s).
        .add(() => {
          if (reduce) gsap.set(split!.lines, { yPercent: 0 })
          else gsap.to(split!.lines, { yPercent: 0, duration: 0.5, stagger: 0.06, ease: 'power3.out' })
        }, 0.7)
        .to({}, { duration: 0.5 }, 0.7) // keep the timeline (and busy) alive until the reveal settles

      active = to
      if (reduce) tl.progress(1)
      return true
    }

    /* ---------------- initial state ---------------- */
    cards.forEach((c, i) => applyRole(c, roleOf(i, active)))
    splitQuote()
    syncLive()

    const ctx = gsap.context(() => {
      /* Entrance (once). Autoplay starts only after it completes. */
      const once = createCueRunner()
      const begin = () => {
        started = true
        schedule()
      }
      if (reduce) {
        begin()
      } else {
        const lines = q('.tm-headline__text')
        gsap.set(lines, { yPercent: 105 })
        once(q('.tm-headline')[0], 0, () =>
          gsap.timeline().to(lines, { yPercent: 0, duration: 0.8, stagger: 0.12, ease: 'power4.out' }),
        )
        const desc = q('.tm-desc')[0]
        const ds = SplitText.create(desc, { type: 'lines', linesClass: 'tm-desc__line' })
        gsap.set(ds.lines, { y: 15, autoAlpha: 0 })
        once(desc, 0.2, () =>
          gsap.timeline().to(ds.lines, { y: 0, autoAlpha: 1, duration: 0.6, stagger: 0.06, ease: 'power3.out' }),
        )

        const activeCard = cards[active]
        const side = cards.filter((c) => c !== activeCard && c.dataset.role !== 'hidden')
        gsap.set(activeCard, { clipPath: 'inset(100% 0% 0% 0% round 24px)' })
        gsap.set(panel, { clipPath: 'inset(0% 100% 0% 0% round 24px)' })
        gsap.set(split!.lines, { yPercent: 105 })
        gsap.set(mark, { scale: 0.6, autoAlpha: 0 })
        gsap.set(side, { autoAlpha: 0 })
        gsap.set(q('.tm-arrow'), { scale: 0, autoAlpha: 0 })
        gsap.set(q('.tp__foot'), { y: 12, autoAlpha: 0 })
        once(carousel, 0.35, () =>
          gsap
            .timeline({ onComplete: begin })
            .to(activeCard, { clipPath: 'inset(0% 0% 0% 0% round 24px)', duration: 1.1, ease: 'power3.inOut', clearProps: 'clipPath' }, 0)
            .to(panel, { clipPath: 'inset(0% 0% 0% 0% round 24px)', duration: 0.9, ease: 'power3.inOut', clearProps: 'clipPath' }, 0.45)
            .fromTo(side, { x: (i: number) => (side[i].dataset.role === 'prev' ? -80 : 80) }, { x: 0, autoAlpha: 1, duration: 0.9, ease: 'power3.out', clearProps: 'transform' }, 0.55)
            .to(mark, { scale: 1, autoAlpha: 1, duration: 0.5, ease: 'power3.out' }, 0.95)
            .add(() => void gsap.to(split!.lines, { yPercent: 0, duration: 0.6, stagger: 0.06, ease: 'power3.out' }), 1.0)
            .to(q('.tp__foot'), { y: 0, autoAlpha: 1, duration: 0.5, ease: 'power3.out' }, 1.2)
            .to(q('.tm-arrow'), { scale: 1, autoAlpha: 1, duration: 0.5, ease: 'back.out(2)', stagger: 0.08 }, 1.1),
        )
      }
      document.fonts?.ready.then(() => {
        // Re-measure quote lines with the final font (keeps the hidden state pre-entrance).
        if (!busy) {
          const lines = splitQuote()
          if (!started && !reduce) gsap.set(lines, { yPercent: 105 })
        }
        ScrollTrigger.refresh(true)
      })
    }, section)

    /* ---------------- inputs ---------------- */
    const off: (() => void)[] = []
    const on = <K extends keyof HTMLElementEventMap>(el: EventTarget, type: K | string, fn: (e: never) => void, opts?: AddEventListenerOptions) => {
      el.addEventListener(type, fn as EventListener, opts)
      off.push(() => el.removeEventListener(type, fn as EventListener, opts))
    }

    // Arrows (magnetic + arrow replacement handled in CSS/quickTo below).
    q('.tm-arrow').forEach((btn) => {
      const dir = btn.classList.contains('tm-arrow--prev') ? -1 : 1
      on(btn, 'click', () => go(dir as 1 | -1))
      if (canHover() && !reduce) {
        const toX = gsap.quickTo(btn, 'x', { duration: 0.5, ease: 'power3.out' })
        const toY = gsap.quickTo(btn, 'y', { duration: 0.5, ease: 'power3.out' })
        on(btn, 'pointermove', (e: PointerEvent) => {
          const r = btn.getBoundingClientRect()
          toX((e.clientX - (r.left + r.width / 2)) * 0.3)
          toY((e.clientY - (r.top + r.height / 2)) * 0.3)
        })
        on(btn, 'pointerleave', () => (toX(0), toY(0)))
      }
    })

    // Preview cards are clickable (never on hover alone).
    let dragMoved = false
    on(track, 'click', (e: MouseEvent) => {
      if (dragMoved) return
      const c = (e.target as HTMLElement).closest<HTMLElement>('.tc')
      if (!c) return
      if (c.dataset.role === 'prev') go(-1)
      else if (c.dataset.role === 'next') go(1)
    })
    on(track, 'keydown', (e: KeyboardEvent) => {
      const c = (e.target as HTMLElement).closest<HTMLElement>('.tc')
      if (!c || (e.key !== 'Enter' && e.key !== ' ')) return
      e.preventDefault()
      if (c.dataset.role === 'prev') go(-1)
      else if (c.dataset.role === 'next') go(1)
    })
    on(carousel, 'keydown', (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') (e.preventDefault(), go(-1))
      if (e.key === 'ArrowRight') (e.preventDefault(), go(1))
    })

    // Pause conditions.
    on(carousel, 'pointerenter', (e: PointerEvent) => e.pointerType === 'mouse' && pause('hover'))
    on(carousel, 'pointerleave', (e: PointerEvent) => e.pointerType === 'mouse' && release('hover'))
    on(carousel, 'focusin', () => pause('focus'))
    on(carousel, 'focusout', (e: FocusEvent) => {
      if (!carousel.contains(e.relatedTarget as Node | null)) release('focus')
    })
    const io = new IntersectionObserver(([en]) => (en.isIntersecting ? release('offscreen') : pause('offscreen')), { threshold: 0.15 })
    io.observe(carousel)
    off.push(() => io.disconnect())
    on(document, 'visibilitychange', () => (document.hidden ? pause('hidden-tab') : release('hidden-tab')))

    // Drag / swipe (horizontal only; vertical scrolling stays native via touch-action: pan-y).
    let startX = 0
    let startY = 0
    let dragging = false
    let pointerId = -1
    on(track, 'pointerdown', (e: PointerEvent) => {
      if (busy || e.button !== 0) return
      startX = e.clientX
      startY = e.clientY
      pointerId = e.pointerId
      dragging = false
      dragMoved = false
    })
    on(track, 'pointermove', (e: PointerEvent) => {
      if (e.pointerId !== pointerId || busy) return
      const dx = e.clientX - startX
      const dy = e.clientY - startY
      if (!dragging) {
        if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) return
        dragging = true
        dragMoved = true
        track.setPointerCapture(pointerId)
        pause('drag')
      }
      gsap.set(track, { x: dx * 0.35 })
    })
    const end = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return
      pointerId = -1
      if (!dragging) return
      dragging = false
      const dx = e.clientX - startX
      gsap.to(track, { x: 0, duration: 0.6, ease: 'power3.out' })
      if (Math.abs(dx) >= DRAG_THRESHOLD) {
        if (!go(dx < 0 ? 1 : -1)) release('drag')
      } else {
        release('drag')
      }
      // Swallow the click that follows a drag.
      setTimeout(() => (dragMoved = false), 0)
    }
    on(track, 'pointerup', end)
    on(track, 'pointercancel', end)

    return () => {
      off.forEach((f) => f())
      timer?.kill()
      current?.kill()
      split?.revert()
      ctx.revert()
      gsap.killTweensOf([track, mark, indexEl, panel, ...cards])
    }
  }, [])

  const first = TESTIMONIALS[0]

  return (
    <section className="tm" id="testimonials" ref={root} aria-labelledby="tm-title">
      <div className="tm__stage">
        <h2 className="tm-headline" id="tm-title">
          <span className="tm-headline__line tm-headline__line--1">
            <span className="tm-headline__text">Client </span>
          </span>
          <span className="tm-headline__line tm-headline__line--2">
            <span className="tm-headline__text">about</span>
          </span>
          <span className="tm-headline__line tm-headline__line--3">
            <span className="tm-headline__text">our work</span>
          </span>
        </h2>

        <p className="tm-desc">
          Digital Marketing refers to the use of digital channels and technologies to promote
          products, services, or brands to consumers.
        </p>

        <div
          className="tm-carousel"
          role="region"
          aria-roledescription="carousel"
          aria-label="Client testimonials"
          tabIndex={-1}
        >
          {/* White testimonial panel (Rectangle 161124265) */}
          <div className="tp">
            <svg className="tp__mark" width="128" height="94" viewBox="0 0 128 94" aria-hidden="true">
              <path
                d="M56.4219 9.8125V63.7812C56.4138 71.5861 53.3097 79.0689 47.7909 84.5877C42.272 90.1066 34.7892 93.2106 26.9844 93.2188C25.6832 93.2188 24.4352 92.7018 23.5151 91.7817C22.595 90.8616 22.0781 89.6137 22.0781 88.3125C22.0781 87.0113 22.595 85.7634 23.5151 84.8433C24.4352 83.9232 25.6832 83.4062 26.9844 83.4062C32.1892 83.4062 37.1809 81.3386 40.8613 77.6582C44.5417 73.9778 46.6094 68.9861 46.6094 63.7812V58.875H9.8125C7.21006 58.875 4.71421 57.8412 2.87401 56.001C1.03381 54.1608 0 51.6649 0 49.0625V9.8125C0 7.21006 1.03381 4.71421 2.87401 2.87401C4.71421 1.03381 7.21006 0 9.8125 0H46.6094C49.2118 0 51.7077 1.03381 53.5479 2.87401C55.3881 4.71421 56.4219 7.21006 56.4219 9.8125ZM117.75 0H80.9531C78.3507 0 75.8548 1.03381 74.0146 2.87401C72.1744 4.71421 71.1406 7.21006 71.1406 9.8125V49.0625C71.1406 51.6649 72.1744 54.1608 74.0146 56.001C75.8548 57.8412 78.3507 58.875 80.9531 58.875H117.75V63.7812C117.75 68.9861 115.682 73.9778 112.002 77.6582C108.322 81.3386 103.33 83.4062 98.125 83.4062C96.8238 83.4062 95.5759 83.9232 94.6558 84.8433C93.7357 85.7634 93.2188 87.0113 93.2188 88.3125C93.2188 89.6137 93.7357 90.8616 94.6558 91.7817C95.5759 92.7018 96.8238 93.2188 98.125 93.2188C105.93 93.2106 113.413 90.1066 118.931 84.5877C124.45 79.0689 127.554 71.5861 127.562 63.7812V9.8125C127.562 7.21006 126.529 4.71421 124.688 2.87401C122.848 1.03381 120.352 0 117.75 0Z"
                fill="#FC5A40"
                fillOpacity="0.5"
              />
            </svg>
            <blockquote className="tp__quote">
              {first.quote}
            </blockquote>
            <div className="tp__foot" aria-hidden="true">
              <span>[First]</span>
              <span>[Present]</span>
              <span className="tp__index-mask">
                <span className="tp__index tabular">01</span>
              </span>
            </div>
          </div>

          {/* Persistent cards: role = prev | active | next | hidden */}
          <div className="tm-track">
            {TESTIMONIALS.map((t, i) => (
              <div
                key={t.id}
                className={`tc tc--${t.id}`}
                data-role={roleOf(i, 0)}
                data-name={t.name}
              >
                <div className="tc__photo">
                  <img src={t.img} alt={`Portrait of ${t.name}`} draggable={false} loading="lazy" decoding="async" />
                </div>
                <div className="tc__shade" aria-hidden="true" />
                <span className="tc__tag" aria-hidden="true">
                  [Present]
                </span>
                <div className="tc__meta">
                  <p className="tc__name">{t.name}</p>
                  <p className="tc__role">{t.role}</p>
                </div>
              </div>
            ))}
          </div>

          <button type="button" className="tm-arrow tm-arrow--prev" aria-label="Previous testimonial">
            <span className="tm-arrow__icons">
              <span className="tm-arrow__icon"><ArrowLeft /></span>
              <span className="tm-arrow__icon tm-arrow__icon--next"><ArrowLeft /></span>
            </span>
          </button>
          <button type="button" className="tm-arrow tm-arrow--next" aria-label="Next testimonial">
            <span className="tm-arrow__icons">
              <span className="tm-arrow__icon"><ArrowRight /></span>
              <span className="tm-arrow__icon tm-arrow__icon--next"><ArrowRight /></span>
            </span>
          </button>
          <p className="tm-live sr-only" aria-live="off" aria-atomic="true" />
        </div>
      </div>
    </section>
  )
}
