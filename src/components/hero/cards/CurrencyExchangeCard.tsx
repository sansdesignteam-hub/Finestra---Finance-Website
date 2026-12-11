import { forwardRef, useImperativeHandle, useRef, useState, type ReactElement } from 'react'
import { flushSync } from 'react-dom'
import { Flip, formatMoney, gsap, prefersReducedMotion, type IntroHandle } from '../../../lib/gsap'
import { ChevronDown, DollarIcon, EuroIcon, SwapIcon } from '../../icons'

type Code = 'EUR' | 'USD'

/** DEMONSTRATION rate only — derived from the design (250 EUR ⇒ 368 USD). No live API in Phase 01. */
const DEMO_RATE_EUR_USD = 368 / 250
const SEND_AMOUNT = 250

const convert = (amount: number, from: Code): number =>
  from === 'EUR' ? amount * DEMO_RATE_EUR_USD : amount / DEMO_RATE_EUR_USD

const ICON: Record<Code, () => ReactElement> = {
  EUR: () => <EuroIcon />,
  USD: () => <DollarIcon />,
}

/** Figma frame 1:5008. */
export const CurrencyExchangeCard = forwardRef<IntroHandle>(function CurrencyExchangeCard(_, ref) {
  const root = useRef<HTMLDivElement>(null)
  const swapIcon = useRef<HTMLSpanElement>(null)
  const amountEls = useRef<Record<Code, HTMLSpanElement | null>>({ EUR: null, USD: null })
  const values = useRef<Record<Code, number>>({ EUR: SEND_AMOUNT, USD: convert(SEND_AMOUNT, 'EUR') })
  const [order, setOrder] = useState<[Code, Code]>(['EUR', 'USD'])
  const busy = useRef(false)

  useImperativeHandle(ref, () => ({
    intro: () => {
      const q = gsap.utils.selector(root)
      const tl = gsap.timeline()
      tl.fromTo(
        q('.fx__row'),
        { y: 14, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.6, ease: 'power3.out', stagger: 0.16 },
        0,
      ).fromTo(
        q('.fx__swap'),
        { scale: 0, rotation: -180 },
        { scale: 1, rotation: 0, duration: 0.7, ease: 'back.out(1.6)' },
        0.28,
      )
      return tl
    },
  }))

  const swap = () => {
    if (busy.current) return
    busy.current = true
    const reduced = prefersReducedMotion()
    const rows = root.current!.querySelectorAll('.fx__row')
    const state = Flip.getState(rows)
    const next: [Code, Code] = [order[1], order[0]]

    // New "send" currency keeps the send amount; the other side is converted.
    const from = next[0]
    const to = next[1]
    const target: Record<Code, number> = { ...values.current }
    target[from] = SEND_AMOUNT
    target[to] = convert(SEND_AMOUNT, from)

    flushSync(() => setOrder(next))

    const tl = gsap.timeline({ onComplete: () => void (busy.current = false) })
    tl.add(Flip.from(state, { duration: reduced ? 0 : 0.6, ease: 'power3.inOut' }), 0)
    tl.to(swapIcon.current, { rotation: '+=180', duration: reduced ? 0 : 0.6, ease: 'power3.inOut' }, 0)
    ;(['EUR', 'USD'] as Code[]).forEach((code) => {
      const proxy = { v: values.current[code] }
      tl.to(
        proxy,
        {
          v: target[code],
          duration: reduced ? 0 : 0.7,
          ease: 'power2.out',
          onUpdate: () => {
            values.current[code] = proxy.v
            const el = amountEls.current[code]
            if (el) el.textContent = formatMoney(proxy.v)
          },
        },
        0.25,
      )
    })
  }

  return (
    <div className="fc fc--exchange" ref={root}>
      <h3 className="fc__title">Online Money Exchange</h3>
      <div className="fx__rows">
        {order.map((code, i) => (
          <div key={code} className={`fx__row${i === 1 ? ' fx__row--alt' : ''}`} data-flip-id={code}>
            <span className="fx__chip">{ICON[code]()}</span>
            <span
              className="fx__amount tabular"
              ref={(el) => {
                amountEls.current[code] = el
              }}
            >
              {formatMoney(values.current[code])}
            </span>
            <span className="fx__code">
              {code}
              <ChevronDown />
            </span>
          </div>
        ))}
        <button
          type="button"
          className="fx__swap"
          onClick={swap}
          aria-label={`Swap currencies (demo rate: 1 EUR = ${DEMO_RATE_EUR_USD.toFixed(3)} USD)`}
          title="Swap · demonstration rate, not live"
        >
          <span className="fx__swap-icon" ref={swapIcon}>
            <SwapIcon />
          </span>
        </button>
      </div>
      <p className="sr-only" aria-live="polite">
        {`Demonstration data. Sending ${order[0]}, receiving ${order[1]}.`}
      </p>
    </div>
  )
})
