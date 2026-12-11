import { forwardRef, useImperativeHandle, useLayoutEffect, useRef } from 'react'
import { gsap, SplitText, type IntroHandle } from '../../lib/gsap'
import './HeroHeadline.css'

/**
 * "SMART © / MONEY / WORK" — Helvetica Neue Medium + Didot, absolutely placed
 * on the Figma cap-height boxes. Each word sits in an overflow-hidden mask.
 */
export const HeroHeadline = forwardRef<IntroHandle>(function HeroHeadline(_, ref) {
  const root = useRef<HTMLHeadingElement>(null)
  const smart = useRef<HTMLSpanElement>(null)
  const split = useRef<SplitText | null>(null)

  /** Keep the metallic gradient continuous across individually moving chars. */
  const paintChars = () => {
    const word = smart.current
    const s = split.current
    if (!word || !s) return
    const w = word.offsetWidth
    const h = word.offsetHeight
    // Phone layout centres SMART and hangs © off its right edge (src/mobile.css).
    root.current?.style.setProperty('--smart-w', `${w}px`)
    // Each char is padded (HeroHeadline.css) so overshooting curves (S, O…)
    // get painted; grow the shared gradient by that bleed on every side too.
    const chars = s.chars as HTMLElement[]
    const p = chars.length ? parseFloat(getComputedStyle(chars[0]).paddingLeft) || 0 : 0
    chars.forEach((c) => {
      c.style.backgroundSize = `${w + 2 * p}px ${h + 2 * p}px`
      c.style.backgroundPosition = `${-p - c.offsetLeft}px ${-p - c.offsetTop}px`
    })
  }

  useLayoutEffect(() => {
    split.current = SplitText.create(smart.current!, { type: 'chars', charsClass: 'hl-char' })
    paintChars()
    let alive = true
    document.fonts?.ready.then(() => alive && paintChars())
    return () => {
      alive = false
      split.current?.revert()
      split.current = null
    }
  }, [])

  useImperativeHandle(ref, () => ({
    intro: () => {
      const q = gsap.utils.selector(root)
      const tl = gsap.timeline()
      // SMART — characters rise from below their mask
      tl.fromTo(
        split.current!.chars,
        { yPercent: 110 },
        { yPercent: 0, duration: 0.9, ease: 'power4.out', stagger: 0.035 },
        0,
      )
        .fromTo(
          q('.headline__copy'),
          { yPercent: 110 },
          { yPercent: 0, duration: 0.9, ease: 'power4.out' },
          0.16,
        )
        // MONEY — whole serif word wipes up through a clip mask
        .fromTo(
          q('.headline__word--money .headline__text'),
          { yPercent: 110, clipPath: 'inset(-40% -6% 100% -6%)' },
          {
            yPercent: 0,
            clipPath: 'inset(-40% -6% -30% -6%)',
            duration: 1,
            ease: 'power4.out',
            clearProps: 'clipPath',
          },
          0.2,
        )
        // WORK — slightly delayed rise
        .fromTo(
          q('.headline__word--work .headline__text'),
          { yPercent: 110 },
          { yPercent: 0, duration: 0.95, ease: 'power4.out' },
          0.4,
        )
      return tl
    },
  }))

  return (
    <h1 className="headline" ref={root} aria-label="Smart Money Work">
      <span className="headline__word headline__word--smart" aria-hidden="true">
        <span className="headline__text headline__metal" ref={smart}>
          SMART
        </span>
      </span>
      <span className="headline__word headline__word--copy" aria-hidden="true">
        <span className="headline__copy">©</span>
      </span>
      <span className="headline__word headline__word--money" aria-hidden="true">
        <span className="headline__text">MONEY</span>
      </span>
      <span className="headline__word headline__word--work" aria-hidden="true">
        <span className="headline__text headline__metal">WORK</span>
      </span>
    </h1>
  )
})
