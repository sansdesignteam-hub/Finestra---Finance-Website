import { forwardRef, useImperativeHandle, useLayoutEffect, useRef } from 'react'
import { canHover, gsap, prefersReducedMotion, type IntroHandle } from '../../lib/gsap'
import { BalanceCard } from './cards/BalanceCard'
import { CurrencyExchangeCard } from './cards/CurrencyExchangeCard'
import { DecorativeCard } from './cards/DecorativeCard'
import { StatisticsCard } from './cards/StatisticsCard'
import './FinancialCardTrack.css'

/**
 * Signature animation: the five cards fly in from beyond the right edge of the
 * viewport (leftmost first) with a -25° rotateY in 1200px perspective, then
 * settle flat. Internal card animations start as each card nearly settles.
 */
export const FinancialCardTrack = forwardRef<IntroHandle>(function FinancialCardTrack(_, ref) {
  const root = useRef<HTMLDivElement>(null)
  const balance = useRef<IntroHandle>(null)
  const exchange = useRef<IntroHandle>(null)
  const stats = useRef<IntroHandle>(null)
  const settled = useRef(false)

  useImperativeHandle(ref, () => ({
    intro: () => {
      settled.current = false
      const cards = gsap.utils.toArray<HTMLElement>('.fcard', root.current)
      const k = Number(getComputedStyle(document.documentElement).getPropertyValue('--k')) || 1
      const vw = document.documentElement.clientWidth
      const DUR = 1.1
      const STAGGER = 0.12
      const tl = gsap.timeline({ onComplete: () => void (settled.current = true) })

      cards.forEach((card, i) => {
        // Distance (in stage px) that puts the card fully outside the right viewport edge.
        const r = card.getBoundingClientRect()
        const startX = (vw - r.left) / k + 40
        tl.fromTo(
          card,
          { x: startX, rotationY: -25, scale: 0.9, transformOrigin: '0% 50%' },
          { x: 0, rotationY: 0, scale: 1, duration: DUR, ease: 'power4.out', immediateRender: true },
          i * STAGGER,
        )
      })

      // Internal animations once each card has nearly settled (~70% of its tween).
      const settle = (i: number) => i * STAGGER + DUR * 0.7
      tl.add(balance.current!.intro(), settle(1))
      tl.add(exchange.current!.intro(), settle(2))
      tl.add(stats.current!.intro(), settle(3))
      return tl
    },
  }))

  // Hover: lift ≤ 8px, tilt ≤ 5°, border highlight — only after settling.
  useLayoutEffect(() => {
    if (prefersReducedMotion() || !canHover()) {
      settled.current = true
      return
    }
    const inners = gsap.utils.toArray<HTMLElement>('.fcard__inner', root.current)
    const cleanups = inners.map((inner) => {
      const card = inner.parentElement!
      gsap.set(inner, { transformPerspective: 900 })
      const rx = gsap.quickTo(inner, 'rotationX', { duration: 0.5, ease: 'power3.out' })
      const ry = gsap.quickTo(inner, 'rotationY', { duration: 0.5, ease: 'power3.out' })
      const y = gsap.quickTo(inner, 'y', { duration: 0.5, ease: 'power3.out' })
      const onMove = (e: PointerEvent) => {
        if (!settled.current) return
        const r = card.getBoundingClientRect()
        const nx = (e.clientX - r.left) / r.width - 0.5
        const ny = (e.clientY - r.top) / r.height - 0.5
        ry(nx * 10) // ±5°
        rx(-ny * 10)
        y(-8)
        card.classList.add('is-hover')
      }
      const onLeave = () => {
        rx(0)
        ry(0)
        y(0)
        card.classList.remove('is-hover')
      }
      card.addEventListener('pointermove', onMove)
      card.addEventListener('pointerleave', onLeave)
      return () => {
        card.removeEventListener('pointermove', onMove)
        card.removeEventListener('pointerleave', onLeave)
        gsap.killTweensOf(inner)
      }
    })
    return () => cleanups.forEach((c) => c())
  }, [])

  return (
    <div className="track" ref={root}>
      <div className="fcard fcard--deco-left">
        <div className="fcard__inner">
          <DecorativeCard side="left" />
        </div>
      </div>
      <div className="fcard fcard--balance">
        <div className="fcard__inner">
          <BalanceCard ref={balance} />
        </div>
      </div>
      <div className="fcard fcard--exchange">
        <div className="fcard__inner">
          <CurrencyExchangeCard ref={exchange} />
        </div>
      </div>
      <div className="fcard fcard--stat">
        <div className="fcard__inner">
          <StatisticsCard ref={stats} />
        </div>
      </div>
      <div className="fcard fcard--deco-right">
        <div className="fcard__inner">
          <DecorativeCard side="right" />
        </div>
      </div>
    </div>
  )
})
