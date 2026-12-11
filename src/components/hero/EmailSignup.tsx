import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { canHover, gsap, prefersReducedMotion, type IntroHandle } from '../../lib/gsap'
import './EmailSignup.css'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

type Status = { kind: 'idle' } | { kind: 'error'; text: string } | { kind: 'note'; text: string }

/**
 * Email field + orange "Sign Up". Validates format only — no backend is
 * connected in Phase 01, so a valid address is NOT reported as registered.
 */
export const EmailSignup = forwardRef<IntroHandle>(function EmailSignup(_, ref) {
  const root = useRef<HTMLFormElement>(null)
  const btn = useRef<HTMLButtonElement>(null)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })

  useImperativeHandle(ref, () => ({
    intro: () => {
      const tl = gsap.timeline()
      tl.fromTo(
        root.current,
        { y: 24, scale: 0.96, autoAlpha: 0 },
        { y: 0, scale: 1, autoAlpha: 1, duration: 0.9, ease: 'power3.out' },
        0,
      ).fromTo(
        btn.current,
        { x: -36, autoAlpha: 0 },
        { x: 0, autoAlpha: 1, duration: 0.8, ease: 'power3.out' },
        0.12,
      )
      return tl
    },
  }))

  // Restrained magnetic pull on the button (desktop, fine pointer only).
  useLayoutEffect(() => {
    const b = btn.current!
    if (prefersReducedMotion() || !canHover()) return
    const inner = b.querySelector('.signup__btn-inner') as HTMLElement
    const xTo = gsap.quickTo(inner, 'x', { duration: 0.5, ease: 'power3.out' })
    const yTo = gsap.quickTo(inner, 'y', { duration: 0.5, ease: 'power3.out' })
    const onMove = (e: PointerEvent) => {
      const r = b.getBoundingClientRect()
      xTo(((e.clientX - r.left) / r.width - 0.5) * 10)
      yTo(((e.clientY - r.top) / r.height - 0.5) * 6)
    }
    const onLeave = () => {
      xTo(0)
      yTo(0)
    }
    b.addEventListener('pointermove', onMove)
    b.addEventListener('pointerleave', onLeave)
    return () => {
      b.removeEventListener('pointermove', onMove)
      b.removeEventListener('pointerleave', onLeave)
      gsap.killTweensOf(inner)
    }
  }, [])

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const value = String(new FormData(e.currentTarget).get('email') ?? '').trim()
    if (!EMAIL_RE.test(value)) {
      setStatus({ kind: 'error', text: value ? 'Please enter a valid email address.' : 'Please enter your email address.' })
      if (!prefersReducedMotion()) {
        gsap.fromTo(root.current, { x: 0 }, { x: 0, duration: 0.4, ease: 'none', keyframes: { x: [0, -6, 5, -3, 2, 0] } })
      }
      return
    }
    setStatus({ kind: 'note', text: 'Sign-up isn’t live yet — your email was not stored.' })
  }

  return (
    <form
      className={`signup${status.kind === 'error' ? ' has-error' : ''}`}
      ref={root}
      noValidate
      onSubmit={onSubmit}
      aria-describedby="signup-status"
    >
      <label htmlFor="signup-email" className="sr-only">
        Email address
      </label>
      <input
        id="signup-email"
        className="signup__input"
        type="email"
        name="email"
        autoComplete="email"
        inputMode="email"
        placeholder="Enter Your Email Here"
        aria-invalid={status.kind === 'error'}
        onInput={() => status.kind !== 'idle' && setStatus({ kind: 'idle' })}
      />
      <button className="signup__btn" type="submit" ref={btn}>
        <span className="signup__btn-inner">
          <span className="signup__roll">
            <span className="signup__roll-text" data-text="Sign Up">
              Sign Up
            </span>
          </span>
        </span>
      </button>
      <p id="signup-status" className={`signup__status signup__status--${status.kind}`} role="status" aria-live="polite">
        {status.kind !== 'idle' ? status.text : ''}
      </p>
    </form>
  )
})
