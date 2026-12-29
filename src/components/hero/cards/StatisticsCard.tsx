import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import { canHover, gsap, type IntroHandle } from '../../../lib/gsap'
import { TrendGreen, TrendRed } from '../../icons'

/* Chart geometry exported from Figma "Vector 3" (1:5050), in a 216×61 box placed at card (15, 45). */
const LINE =
  'M1.00024 44.3481C3.86617 45.6845 10.642 49.4096 14.8181 53.6191C20.0382 58.881 36.9266 64.644 47.0597 52.1157C57.1928 39.5874 61.7988 35.0772 69.1683 35.0772C76.5378 35.0772 81.4508 33.3232 89.7415 20.2937C98.0322 7.26428 100.736 0.969337 110.929 1.00011C120.783 1.02986 125.77 8.76768 128.124 13.0273L133.652 22.7994C135.903 26.892 141.958 33.8237 150.822 34.5617C159.686 35.2997 166.501 31.5535 173.57 25.3051C180.153 19.4859 191.687 13.2779 201.513 25.3051C209.373 34.9268 213.386 38.3345 214.409 38.8357'
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'] as const
/** Vertical guide x-positions (card coords) from Figma Lines 7–12. */
const GUIDES = [27, 66, 104, 143, 181, 220]
const CHART_X = 15
/** Resting indicator position from Figma "Ellipse 8" (centre, chart coords). */
const REST = { x: 123.5, y: 15 }

/** Demonstration values only: maps the curve height to a monthly spend figure. */
const demoValue = (y: number) => Math.round(1180 - (y / 61) * 720)

export const StatisticsCard = forwardRef<IntroHandle>(function StatisticsCard(_, ref) {
  const root = useRef<HTMLDivElement>(null)
  const path = useRef<SVGPathElement>(null)
  const dot = useRef<HTMLSpanElement>(null)
  const tip = useRef<HTMLSpanElement>(null)
  const [tipText, setTipText] = useState('')

  useImperativeHandle(ref, () => ({
    intro: () => {
      const q = gsap.utils.selector(root)
      const p = path.current!
      const len = p.getTotalLength()
      const tl = gsap.timeline()
      tl.fromTo(
        q('.st__guide'),
        { scaleY: 0, transformOrigin: '50% 100%' },
        { scaleY: 1, duration: 0.6, ease: 'power3.out', stagger: 0.05 },
        0,
      )
        .fromTo(
          p,
          { strokeDasharray: len, strokeDashoffset: len },
          { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut', clearProps: 'strokeDasharray,strokeDashoffset' },
          0.05,
        )
        .fromTo(q('.st__month'), { autoAlpha: 0, y: 4 }, { autoAlpha: 0.7, y: 0, duration: 0.4, stagger: 0.05 }, 0.2)
        .fromTo(
          dot.current,
          { scale: 0, autoAlpha: 0 },
          { scale: 1, autoAlpha: 1, duration: 0.45, ease: 'back.out(2.2)' },
          0.85,
        )
        .fromTo(
          q('.st__metric'),
          { y: 8, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.5, ease: 'power3.out', stagger: 0.1 },
          0.6,
        )
        .fromTo(q('.st__link'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 0.8)
      return tl
    },
  }))

  // Indicator that rides the curve: follows hover, and can be grabbed and
  // dragged along the line (mouse, pen or touch); it stays where it's dropped.
  useLayoutEffect(() => {
    const area = root.current!.querySelector('.st__chart') as HTMLElement
    const p = path.current!
    const d = dot.current!
    const t = tip.current!
    gsap.set(t, { xPercent: -50, yPercent: -100 })

    // Path samples for fast x → point lookup. Measured on the first pointer
    // contact: 240 path queries are too slow to run while the page loads.
    const samples: { x: number; y: number }[] = []
    const at = (x: number) => {
      if (!samples.length) {
        const len = p.getTotalLength()
        for (let i = 0; i <= 240; i++) {
          const pt = p.getPointAtLength((i / 240) * len)
          samples.push({ x: pt.x, y: pt.y })
        }
      }
      let best = samples[0]
      for (const s of samples) if (Math.abs(s.x - x) < Math.abs(best.x - x)) best = s
      return best
    }

    const fast = { duration: 0.12, ease: 'power2.out' }
    const soft = { duration: 0.35, ease: 'power3.out' }
    const mk = (el: Element, prop: string) => ({
      fast: gsap.quickTo(el, prop, fast),
      soft: gsap.quickTo(el, prop, soft),
    })
    const dx = mk(d, 'x')
    const dy = mk(d, 'y')
    const tx = mk(t, 'x')
    const ty = mk(t, 'y')

    let dragging = false
    let rest = { x: REST.x, y: REST.y }

    const place = (pt: { x: number; y: number }, mode: 'fast' | 'soft') => {
      dx[mode](pt.x - REST.x)
      dy[mode](pt.y - REST.y)
      // keep the tooltip inside the card
      tx[mode](gsap.utils.clamp(48, 176, pt.x) - REST.x)
      ty[mode](pt.y - REST.y)
    }
    const pointFromEvent = (e: PointerEvent) => {
      const r = area.getBoundingClientRect()
      const scale = r.width / 216
      return at(gsap.utils.clamp(1, 214.4, (e.clientX - r.left) / scale))
    }
    const showTip = (pt: { x: number; y: number }) => {
      const month = MONTHS[gsap.utils.clamp(0, 5, Math.round((pt.x + CHART_X - GUIDES[0]) / ((GUIDES[5] - GUIDES[0]) / 5)))]
      setTipText(`${month} · ${demoValue(pt.y).toLocaleString('en-US')} USD`)
      gsap.to(t, { autoAlpha: 1, duration: 0.2, overwrite: 'auto' })
    }

    const onDown = (e: PointerEvent) => {
      dragging = true
      area.setPointerCapture(e.pointerId)
      area.classList.add('is-dragging')
      gsap.to(d, { scale: 1.35, duration: 0.25, ease: 'back.out(2)', overwrite: 'auto' })
      const pt = pointFromEvent(e)
      place(pt, 'soft')
      showTip(pt)
    }
    const onMove = (e: PointerEvent) => {
      if (!dragging && (e.pointerType !== 'mouse' || !canHover())) return
      const pt = pointFromEvent(e)
      place(pt, dragging ? 'fast' : 'soft')
      showTip(pt)
    }
    const onUp = (e: PointerEvent) => {
      if (!dragging) return
      dragging = false
      area.classList.remove('is-dragging')
      if (area.hasPointerCapture(e.pointerId)) area.releasePointerCapture(e.pointerId)
      gsap.to(d, { scale: 1, duration: 0.3, ease: 'back.out(2)', overwrite: 'auto' })
      rest = pointFromEvent(e) // dot stays where it was dropped
      if (e.pointerType !== 'mouse') gsap.to(t, { autoAlpha: 0, duration: 0.3, delay: 1.2 })
    }
    const onLeave = () => {
      if (dragging) return
      place(rest, 'soft')
      gsap.to(t, { autoAlpha: 0, duration: 0.2, overwrite: 'auto' })
    }

    area.addEventListener('pointerdown', onDown)
    area.addEventListener('pointermove', onMove)
    area.addEventListener('pointerup', onUp)
    area.addEventListener('pointercancel', onUp)
    area.addEventListener('pointerleave', onLeave)
    return () => {
      area.removeEventListener('pointerdown', onDown)
      area.removeEventListener('pointermove', onMove)
      area.removeEventListener('pointerup', onUp)
      area.removeEventListener('pointercancel', onUp)
      area.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return (
    <div className="fc fc--stat" ref={root}>
      <h3 className="st__title">Statistic</h3>

      <div className="st__chart" aria-label="Monthly spending chart, demonstration data" role="img">
        {GUIDES.map((x) => (
          <span key={x} className="st__guide" style={{ left: x - CHART_X }} />
        ))}
        <svg className="st__svg" width="216" height="61" viewBox="0 0 216 61" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="st-line" x1="1" y1="30.3" x2="214.4" y2="30.3" gradientUnits="userSpaceOnUse">
              <stop stopColor="white" />
              <stop offset="1" stopColor="white" stopOpacity="0.5" />
            </linearGradient>
          </defs>
          <path ref={path} d={LINE} stroke="url(#st-line)" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span className="st__dot" ref={dot} style={{ left: REST.x, top: REST.y }} />
        <span className="st__tip" ref={tip} style={{ left: REST.x, top: REST.y }} aria-hidden="true">
          <span className="st__tip-demo">Demo</span>
          {tipText}
        </span>
      </div>

      <div className="st__months" aria-hidden="true">
        {MONTHS.map((m, i) => (
          <span key={m} className="st__month" style={{ left: GUIDES[i] }}>
            {m}
          </span>
        ))}
      </div>

      <div className="st__metrics">
        <div className="st__metric">
          <span className="st__label">Avg monthly spend</span>
          <span className="st__value-row">
            <span className="st__value tabular">820.00 USD</span>
            <span className="st__delta st__delta--up">
              <TrendGreen />
              11.9%
            </span>
          </span>
        </div>
        <div className="st__metric">
          <span className="st__label">Spent this month</span>
          <span className="st__value-row">
            <span className="st__value tabular">440.00 USD</span>
            <span className="st__delta st__delta--down">
              <TrendRed />
              3.9%
            </span>
          </span>
        </div>
      </div>

      {/* Part of the mock app card: no details page exists, so not a link. */}
      <span className="st__link">See details</span>
    </div>
  )
})
