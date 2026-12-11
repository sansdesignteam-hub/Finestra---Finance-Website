import { forwardRef, useImperativeHandle, useLayoutEffect, useRef } from 'react'
import { onSiteReady } from '../../lib/siteReady'
import { canHover, gsap, prefersReducedMotion, type IntroHandle } from '../../lib/gsap'
import { CursorLeft, CursorRight, TrendUpIcon } from '../icons'
import './FloatingLabels.css'

/** Seconds per typed character. */
const TYPE_SPEED = 0.065

/**
 * Builds "type this chip's text" into a timeline: the pill pops in empty with a
 * caret, its text is typed one character at a time (the pill grows with it),
 * then the caret blinks out.
 */
function typeChip(chip: HTMLElement): gsap.core.Timeline {
  const textEl = chip.querySelector<HTMLElement>('.chip__text')!
  const caret = chip.querySelector<HTMLElement>('.chip__caret')!
  const full = chip.dataset.text ?? textEl.textContent ?? ''
  const state = { n: 0 }
  const tl = gsap.timeline()
  tl.set(textEl, { textContent: '' })
    .fromTo(chip, { scale: 0.4, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.35, ease: 'back.out(2)' })
    .set(caret, { display: 'inline-block', autoAlpha: 1 }, '<')
    .to(state, {
      n: full.length,
      duration: full.length * TYPE_SPEED,
      ease: 'none',
      onUpdate: () => {
        textEl.textContent = full.slice(0, Math.round(state.n))
      },
    })
    .to(caret, { autoAlpha: 0, duration: 0.12, repeat: 3, yoyo: true, ease: 'steps(1)' })
    .set(caret, { autoAlpha: 0, display: 'none' })
  return tl
}

/**
 * Decorative tags around the headline. Three nested layers keep the motions
 * independent:  .fl (pointer parallax) › .fl__float (idle bob) › .fl__body (entrance)
 * On load the two cursors glide in along a curve, "click", and the pill next to
 * them types its label.
 */
export const FloatingLabels = forwardRef<IntroHandle>(function FloatingLabels(_, ref) {
  const root = useRef<HTMLDivElement>(null)

  useImperativeHandle(ref, () => ({
    intro: () => {
      const q = gsap.utils.selector(root)
      const tl = gsap.timeline()

      // Bodies of the cursor groups stay put; their parts animate individually.
      gsap.set(q('.fl--finance .fl__body, .fl--business .fl__body'), { autoAlpha: 1 })

      // Plain chips without cursors: slide in from their side.
      tl.fromTo(
        q('.fl--growth .fl__body'),
        { x: -40, scale: 0.9, autoAlpha: 0 },
        { x: 0, scale: 1, autoAlpha: 1, duration: 0.85, ease: 'power3.out' },
        0.1,
      )
      tl.fromTo(
        q('.fl--website .fl__body'),
        { x: -40, autoAlpha: 0 },
        { x: 0, autoAlpha: 1, duration: 0.6, ease: 'power3.out' },
        0,
      )
      tl.add(typeChip(q('.fl--website .chip')[0]), 0.25)

      // Cursor flights: x and y use different eases so the path curves.
      const flights = [
        { sel: '.fl--finance', from: { x: -170, y: 120, rotation: -18 }, at: 0.05 },
        { sel: '.fl--business', from: { x: 190, y: -110, rotation: 16 }, at: 0.2 },
      ]
      flights.forEach(({ sel, from, at }) => {
        const cursor = q(`${sel} .fl__cursor`)[0]
        const chip = q(`${sel} .chip`)[0]
        const FLY = 1.05
        tl.fromTo(cursor, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25 }, at)
          .fromTo(cursor, { x: from.x }, { x: 0, duration: FLY, ease: 'power2.inOut' }, at)
          .fromTo(cursor, { y: from.y }, { y: 0, duration: FLY, ease: 'power3.out' }, at)
          .fromTo(cursor, { rotation: from.rotation }, { rotation: 0, duration: FLY, ease: 'power2.out' }, at)
          // click
          .to(cursor, { scale: 0.82, duration: 0.09, ease: 'power2.in' }, at + FLY - 0.02)
          .to(cursor, { scale: 1, duration: 0.25, ease: 'back.out(3)' }, '>')
          .add(typeChip(chip), at + FLY + 0.02)
      })
      return tl
    },
  }))

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return
    const el = root.current!
    const hero = el.closest('.hero') as HTMLElement | null

    // Ambient loops start with the hero intro (after the preloader), not on mount.
    const ctx = gsap.context(() => {}, el)
    const offReady = onSiteReady(() =>
      ctx.add(() => {
      // Idle float — starts after typing; different amplitude, duration and phase per element.
      gsap.utils.toArray<HTMLElement>('.fl__float').forEach((f, i) => {
        const amp = gsap.utils.random(4, 8)
        const dur = gsap.utils.random(4, 6)
        gsap.fromTo(
          f,
          { y: 0 },
          {
            keyframes: { y: [0, -amp / 2, 0, amp / 2, 0] },
            duration: dur,
            ease: 'sine.inOut',
            repeat: -1,
            delay: 3.4 + i * 0.37,
          },
        )
      })

      // Multiplayer-style cursors: after the intro each cursor (with its name
      // tag) roams between waypoints, pauses, "clicks", and finally returns
      // home before looping. Waypoints are offsets from the Figma position and
      // stay inside safe zones (never over the headline, sign-up or cards).
      const roam = [
        {
          sel: '.fl--finance .fl__body',
          cursor: '.fl__cursor--left',
          delay: 3.2,
          points: [
            { x: 70, y: -170 },
            { x: -120, y: -40 },
            { x: 40, y: 150 },
            { x: -60, y: 90 },
            { x: 0, y: 0 },
          ],
          // Phone artboard: stay in the gap left of WORK, above the sign-up.
          // (Values are pre-zoom: the tags render at 0.72 on phones.)
          mobile: [
            { x: 28, y: -56 },
            { x: 56, y: -14 },
            { x: 0, y: -83 },
            { x: 14, y: 0 },
            { x: 0, y: 0 },
          ],
        },
        {
          sel: '.fl--business .fl__body',
          cursor: '.fl__cursor--right',
          delay: 4.1,
          points: [
            { x: 190, y: -140 },
            { x: 240, y: 40 },
            { x: 60, y: 105 },
            { x: 150, y: -60 },
            { x: 0, y: 0 },
          ],
          // Phone artboard: drift around the top-right corner, never off-screen.
          mobile: [
            { x: -69, y: -11 },
            { x: 14, y: -6 },
            { x: -28, y: 33 },
            { x: 0, y: 0 },
          ],
        },
      ]
      // Phones use their own waypoints sized for the 390 artboard.
      const phone = document.documentElement.dataset.bp === 'm'
      roam.forEach(({ sel, cursor, delay, points: desk, mobile }) => {
        const points = phone ? mobile : desk
        const tl = gsap.timeline({ repeat: -1, delay, repeatDelay: 1.2 })
        let prev = { x: 0, y: 0 }
        points.forEach((pt) => {
          const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y)
          const dur = gsap.utils.clamp(0.9, 1.8, dist / 140)
          // Different eases on x and y bend the path like a real hand movement.
          tl.to(sel, { x: pt.x, duration: dur, ease: 'power2.inOut' })
            .to(sel, { y: pt.y, duration: dur, ease: 'power1.inOut' }, '<')
            .to(cursor, { rotation: gsap.utils.clamp(-10, 10, (pt.x - prev.x) / 18), duration: dur / 2, ease: 'sine.out', yoyo: true, repeat: 1 }, '<')
            // click at the stop, then linger
            .to(cursor, { scale: 0.82, duration: 0.09, ease: 'power2.in', yoyo: true, repeat: 1 })
            .to({}, { duration: gsap.utils.random(0.9, 1.8) })
          prev = pt
        })
      })
      }),
    )

    if (!hero || !canHover()) return () => (offReady(), ctx.revert())

    // Pointer parallax with per-element intensity (8–15px).
    const items = gsap.utils.toArray<HTMLElement>('.fl', el).map((node) => {
      const depth = Number(node.dataset.depth ?? 10)
      return {
        depth,
        x: gsap.quickTo(node, 'x', { duration: 0.9, ease: 'power3.out' }),
        y: gsap.quickTo(node, 'y', { duration: 0.9, ease: 'power3.out' }),
      }
    })
    const onMove = (e: PointerEvent) => {
      const r = hero.getBoundingClientRect()
      const nx = ((e.clientX - r.left) / r.width) * 2 - 1
      const ny = ((e.clientY - r.top) / r.height) * 2 - 1
      items.forEach((it) => {
        it.x(nx * it.depth)
        it.y(ny * it.depth * 0.7)
      })
    }
    const onLeave = () => items.forEach((it) => (it.x(0), it.y(0)))
    hero.addEventListener('pointermove', onMove)
    hero.addEventListener('pointerleave', onLeave)
    return () => {
      hero.removeEventListener('pointermove', onMove)
      hero.removeEventListener('pointerleave', onLeave)
      offReady()
      ctx.revert()
    }
  }, [])

  return (
    <div className="floating" ref={root} aria-hidden="true">
      <div className="fl fl--website" data-side="left" data-depth="9">
        <div className="fl__float">
          <div className="fl__body">
            <span className="chip chip--glass" data-text="Finance Website">
              <span className="chip__text">Finance Website</span>
              <span className="chip__caret" />
            </span>
          </div>
        </div>
      </div>

      <div className="fl fl--finance" data-side="left" data-depth="14">
        <div className="fl__float">
          <div className="fl__body">
            <span className="chip chip--butter" data-text="Finance">
              <span className="chip__text">Finance</span>
              <span className="chip__caret" />
            </span>
            <CursorLeft className="fl__cursor fl__cursor--left" />
          </div>
        </div>
      </div>

      <div className="fl fl--growth" data-side="left" data-depth="11">
        <div className="fl__float">
          <div className="fl__body growth">
            <span className="growth__label">Finance</span>
            <span className="growth__icon">
              <TrendUpIcon />
            </span>
          </div>
        </div>
      </div>

      <div className="fl fl--business" data-side="right" data-depth="13">
        <div className="fl__float">
          <div className="fl__body">
            <CursorRight className="fl__cursor fl__cursor--right" />
            <span className="chip chip--lime" data-text="Business">
              <span className="chip__text">Business</span>
              <span className="chip__caret" />
            </span>
          </div>
        </div>
      </div>
    </div>
  )
})
