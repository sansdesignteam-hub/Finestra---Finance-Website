import { forwardRef, useImperativeHandle, useRef } from 'react'
import { gsap } from '../../lib/gsap'

/** Figma 1:5144 — bars measured from the frame origin (896, 409.25), bottom = 284.41. */
const BARS = [
  { x: 44.08, h: 74.04, c: 'var(--c-green-100)' },
  { x: 110.18, h: 100.49, c: 'var(--c-green-200)' },
  { x: 176.28, h: 129.57, c: 'var(--c-green-400)' },
  { x: 242.4, h: 166.59, c: 'var(--c-green-600)' },
  { x: 313.8, h: 203.61, c: 'var(--c-green-800)' },
] as const

/** Vector 4474, verbatim from Figma (local coordinates). */
const LINE_D = 'M 0 87.7356 C 137.7749 98.9044 137.4398 -4.9074 259.6085 0.1814'
const LINE_START = { x: 0, y: 87.7356 }
const LINE_END = { x: 259.6085, y: 0.1814 }

/** Exact Figma value, including its unusual grouping. */
const VALUE = 1323212
const VALUE_TEXT = '$132,3212'
const formatValue = (n: number) => `$${Math.floor(n / 10000)},${String(n % 10000).padStart(4, '0')}`

export interface AnalyticsHandle {
  /** Puts every piece in its pre-entrance state (JS only; static HTML stays final). */
  prepare: () => void
  intro: () => gsap.core.Timeline
}

export const AnalyticsChart = forwardRef<AnalyticsHandle>(function AnalyticsChart(_, ref) {
  const root = useRef<HTMLDivElement>(null)

  useImperativeHandle(ref, () => {
    const q = () => gsap.utils.selector(root.current!)
    const pathLen = () => (q()('.ms-line__path')[0] as unknown as SVGPathElement).getTotalLength()
    return {
      prepare: () => {
        const $ = q()
        const len = pathLen()
        gsap.set($('.ms-bar'), { scaleY: 0, transformOrigin: '50% 100%' })
        gsap.set($('.ms-line__path'), { strokeDasharray: len, strokeDashoffset: len })
        gsap.set($('.ms-line__dot'), { scale: 0, transformOrigin: '50% 50%', transformBox: 'fill-box' })
        $('.ms-analytics__num')[0].textContent = formatValue(0)
      },
      intro: () => {
        const $ = q()
        const num = $('.ms-analytics__num')[0]
        const n = { v: 0 }
        const path = $('.ms-line__path')[0] as unknown as SVGPathElement
        const tip = $('.ms-line__dot--end')[0] as unknown as SVGCircleElement
        const len = path.getTotalLength()
        const draw = { p: 0 }
        tip.setAttribute('cx', String(LINE_START.x))
        tip.setAttribute('cy', String(LINE_START.y))
        return (
          gsap
            .timeline()
            // 0.85 — bars grow left → right from the bottom centre.
            .to($('.ms-bar'), { scaleY: 1, duration: 0.8, stagger: 0.12, ease: 'power3.out' }, 0)
            // 1.10 — value counts up in its original format.
            .to(
              n,
              {
                v: VALUE,
                duration: 1.2,
                ease: 'power3.out',
                onUpdate: () => (num.textContent = formatValue(Math.round(n.v))),
                onComplete: () => (num.textContent = VALUE_TEXT),
              },
              0.25,
            )
            // 1.30 — line draws; each indicator appears once the line reaches it.
            .to($('.ms-line__dot--start'), { scale: 1, duration: 0.35, ease: 'power3.out' }, 0.45)
            // The end indicator rides the line's tip and settles exactly on its point.
            .fromTo(
              draw,
              { p: 0 },
              {
                p: 1,
                duration: 1.2,
                ease: 'power2.inOut',
                onUpdate: () => {
                  const l = len * draw.p
                  path.style.strokeDashoffset = String(len - l)
                  const pt = path.getPointAtLength(l)
                  tip.setAttribute('cx', String(pt.x))
                  tip.setAttribute('cy', String(pt.y))
                },
                onComplete: () => {
                  tip.setAttribute('cx', String(LINE_END.x))
                  tip.setAttribute('cy', String(LINE_END.y))
                },
              },
              0.45,
            )
            .to(tip, { scale: 1, duration: 0.3, ease: 'power2.out' }, 0.5)
        )
      },
    }
  }, [])

  return (
    <div className="ms-analytics" ref={root} role="group" aria-label={`Analytics: ${VALUE_TEXT}`}>
      <div className="ms-analytics__head" aria-hidden="true">
        <span className="ms-analytics__badge">
          <svg width="29.38" height="29.38" viewBox="0 0 30 30" fill="none" aria-hidden="true">
            <path
              d="M19.2818 14.6909C19.2818 15.5989 19.0125 16.4865 18.5081 17.2415C18.0036 17.9964 17.2866 18.5849 16.4477 18.9323C15.6089 19.2798 14.6858 19.3707 13.7952 19.1936C12.9047 19.0164 12.0867 18.5792 11.4446 17.9371C10.8026 17.2951 10.3653 16.4771 10.1882 15.5865C10.011 14.696 10.102 13.7729 10.4494 12.934C10.7969 12.0951 11.3853 11.3781 12.1403 10.8737C12.8953 10.3692 13.7829 10.1 14.6909 10.1C15.9085 10.1 17.0762 10.5837 17.9371 11.4446C18.7981 12.3056 19.2818 13.4733 19.2818 14.6909ZM28.4636 7.34543V22.0363C28.4636 22.2799 28.3669 22.5134 28.1947 22.6856C28.0225 22.8578 27.7889 22.9545 27.5454 22.9545H1.83633C1.59282 22.9545 1.35927 22.8578 1.18708 22.6856C1.01489 22.5134 0.918152 22.2799 0.918152 22.0363V7.34543C0.918152 7.10191 1.01489 6.86837 1.18708 6.69618C1.35927 6.52398 1.59282 6.42725 1.83633 6.42725H27.5454C27.7889 6.42725 28.0225 6.52398 28.1947 6.69618C28.3669 6.86837 28.4636 7.10191 28.4636 7.34543ZM26.6272 12.6651C25.5847 12.3569 24.6358 11.7927 23.867 11.0239C23.0982 10.2551 22.534 9.3062 22.2257 8.26361H7.15605C6.84778 9.3062 6.28356 10.2551 5.51478 11.0239C4.74601 11.7927 3.79711 12.3569 2.75452 12.6651V16.7166C3.79711 17.0249 4.74601 17.5891 5.51478 18.3579C6.28356 19.1267 6.84778 20.0756 7.15605 21.1182H22.2257C22.534 20.0756 23.0982 19.1267 23.867 18.3579C24.6358 17.5891 25.5847 17.0249 26.6272 16.7166V12.6651Z"
              fill="var(--c-green-600)"
            />
          </svg>
        </span>
        <span className="ms-analytics__title">Analytics</span>
      </div>
      <p className="ms-analytics__value" aria-hidden="true">
        <span className="ms-analytics__num tabular">{VALUE_TEXT}</span>
      </p>

      <div className="ms-bars" aria-hidden="true">
        {BARS.map((b) => (
          <span
            key={b.x}
            className="ms-bar"
            style={{ left: b.x, height: b.h, top: 284.41 - b.h, background: b.c }}
          />
        ))}
      </div>

      <svg
        className="ms-line"
        viewBox="-6 -6 272 106"
        width="272"
        height="106"
        aria-hidden="true"
      >
        <path className="ms-line__path" d={LINE_D} />
        <circle className="ms-line__dot ms-line__dot--start" cx={LINE_START.x} cy={LINE_START.y} r="5.43" />
        <circle className="ms-line__dot ms-line__dot--end" cx={LINE_END.x} cy={LINE_END.y} r="5.43" />
      </svg>
    </div>
  )
})
