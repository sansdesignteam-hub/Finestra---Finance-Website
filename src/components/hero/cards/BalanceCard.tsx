import { forwardRef, useImperativeHandle, useRef } from 'react'
import { formatMoney, gsap, type IntroHandle } from '../../../lib/gsap'
import { ArrowDownSmall, ArrowUpSmall } from '../../icons'

const BALANCE = 5500

/** Figma frame 1:4976. Copy kept verbatim from the design. */
export const BalanceCard = forwardRef<IntroHandle>(function BalanceCard(_, ref) {
  const root = useRef<HTMLDivElement>(null)
  const amount = useRef<HTMLSpanElement>(null)

  useImperativeHandle(ref, () => ({
    intro: () => {
      const q = gsap.utils.selector(root)
      const n = { v: 0 }
      const tl = gsap.timeline()
      tl.fromTo(q('.bal__pill'), { y: 6, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5, ease: 'power3.out' }, 0)
        .fromTo(
          n,
          { v: 0 },
          {
            v: BALANCE,
            duration: 0.8,
            ease: 'power2.out',
            onUpdate: () => {
              if (amount.current) amount.current.textContent = `$${formatMoney(n.v)}`
            },
          },
          0.05,
        )
        .fromTo(
          q('.bal__stat'),
          { y: 12, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.6, ease: 'power3.out', stagger: 0.14 },
          0.3,
        )
        .fromTo(
          q('.bal__badge'),
          { scale: 0.4, autoAlpha: 0 },
          { scale: 1, autoAlpha: 1, duration: 0.45, ease: 'back.out(2)', stagger: 0.14 },
          0.55,
        )
      return tl
    },
  }))

  return (
    <div className="fc fc--balance" ref={root}>
      <h3 className="fc__title">Online Money Exchange</h3>
      <span className="bal__pill">My Balance</span>
      <p className="bal__amount">
        <span className="bal__value tabular" ref={amount}>
          ${formatMoney(BALANCE)}
        </span>
        <span className="bal__unit">USD</span>
      </p>
      <div className="bal__stats">
        <div className="bal__stat">
          <div className="bal__stat-head">
            <span className="bal__dot">
              <ArrowUpSmall />
            </span>
            Income
          </div>
          <div className="bal__stat-row">
            <span className="bal__stat-value tabular">
              $5,440<small>USD</small>
            </span>
            <span className="bal__badge bal__badge--up">+16%</span>
          </div>
        </div>
        <div className="bal__stat">
          <div className="bal__stat-head">
            <span className="bal__dot">
              <ArrowDownSmall />
            </span>
            Expense
          </div>
          <div className="bal__stat-row">
            <span className="bal__stat-value tabular">
              $5,440<small>USD</small>
            </span>
            <span className="bal__badge bal__badge--down">-10%</span>
          </div>
        </div>
      </div>
    </div>
  )
})
