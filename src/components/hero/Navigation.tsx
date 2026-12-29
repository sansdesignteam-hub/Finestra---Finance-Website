import { forwardRef, useCallback, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import { gsap, prefersReducedMotion, type IntroHandle } from '../../lib/gsap'
import { AboutIcon, DollarCircleIcon, HomeIcon, LogoMark, ProceduresIcon, ReviewsIcon } from '../icons'
import { ctaMailto, scrollToSection } from '../../lib/contact'
import avatar from '../../assets/img/avatar-profile.webp'
import './Navigation.css'

/**
 * Each item anchors to a homepage section (`target` = section id). The Figma
 * "Blog" item was dropped: the site has no blog, so it had no destination.
 */
const ITEMS = [
  { id: 'home', label: 'Home', Icon: HomeIcon, target: 'top' },
  { id: 'about', label: 'About Us', Icon: AboutIcon, target: 'why' },
  { id: 'reviews', label: 'Reviews', Icon: ReviewsIcon, target: 'testimonials' },
  { id: 'procedures', label: 'Procedures', Icon: ProceduresIcon, target: 'services' },
] as const

/** Icon slot size when revealed: 20px icon + 8px gap (Figma "Frame 1321314697"). */
const ICON_W = 20
const ICON_GAP = 8

type ItemId = (typeof ITEMS)[number]['id']

export const Navigation = forwardRef<IntroHandle>(function Navigation(_, ref) {
  const root = useRef<HTMLElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const pill = useRef<HTMLSpanElement>(null)
  const itemRefs = useRef<Record<string, HTMLAnchorElement | null>>({})
  const quick = useRef<{ x: gsap.QuickToFunc; w: gsap.QuickToFunc } | null>(null)
  const [active, setActive] = useState<ItemId>('home')
  // Phone menu (the capsule becomes a dropdown under a menu button).
  const [menuOpen, setMenuOpen] = useState(false)
  const toggleMenu = (open: boolean) => {
    setMenuOpen(open)
    const cap = root.current?.querySelector('.nav__capsule')
    if (open && cap && !prefersReducedMotion()) {
      gsap.fromTo(cap, { y: -10, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.35, ease: 'power3.out', overwrite: 'auto' })
      gsap.fromTo(root.current!.querySelectorAll('.nav__item'), { y: 8, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.35, ease: 'power3.out', stagger: 0.04, overwrite: 'auto' })
    }
  }
  // Phone menu closes on Escape (focus back to the button) and on outside tap.
  useLayoutEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setMenuOpen(false)
      root.current?.querySelector<HTMLButtonElement>('.nav__menu-btn')?.focus()
    }
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [menuOpen])
  const activeRef = useRef<ItemId>('home')
  activeRef.current = active

  useImperativeHandle(ref, () => ({
    intro: () => {
      const q = gsap.utils.selector(root)
      const tl = gsap.timeline({ defaults: { ease: 'power3.out', duration: 0.9 } })
      tl.fromTo(q('.nav__logo'), { x: -40, autoAlpha: 0 }, { x: 0, autoAlpha: 1 }, 0)
        .fromTo(
          q('.nav__capsule'),
          { y: -60, scale: 0.85, autoAlpha: 0 },
          { y: 0, scale: 1, autoAlpha: 1 },
          0.04,
        )
        .fromTo(
          q('.nav__item'),
          { y: 10, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.6, stagger: 0.06 },
          0.22,
        )
        .fromTo(q('.nav__pill'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 }, 0.3)
        .fromTo(
          q('.nav__right > *'),
          { x: 40, autoAlpha: 0 },
          { x: 0, autoAlpha: 1, stagger: 0.06 },
          0.06,
        )
      return tl
    },
  }))

  const highlighted = useRef<ItemId>('home')
  const iconTween = useRef<gsap.core.Tween | null>(null)

  /** Retarget the pill to the highlighted item's current (possibly animating) box. */
  const syncPill = useCallback((immediate = false) => {
    const el = itemRefs.current[highlighted.current]
    if (!el || !pill.current) return
    // Sub-pixel box relative to the capsule's padding edge (offset* round to ints,
    // which left the pill 1px off the 4px ring on some items). Undo stage scale.
    const cap = pill.current.offsetParent as HTMLElement | null
    if (!cap) return // hidden (phone menu closed)
    const cr = cap.getBoundingClientRect()
    const er = el.getBoundingClientRect()
    const k = cr.width / cap.offsetWidth || 1
    const x = (er.left - cr.left) / k - cap.clientLeft
    const w = er.width / k
    if (immediate || !quick.current || prefersReducedMotion()) {
      gsap.set(pill.current, { x, width: w })
      return
    }
    quick.current.x(x)
    quick.current.w(w)
  }, [])

  /**
   * Highlight one item: its icon slides open, every other icon closes (so the
   * capsule's total width stays constant), and the pill follows live.
   */
  const movePill = useCallback(
    (id: ItemId, immediate = false) => {
      highlighted.current = id
      const icons = ITEMS.map((it) => itemRefs.current[it.id]?.querySelector('.nav__icon')).filter(Boolean) as HTMLElement[]
      const vars = (el: HTMLElement) => {
        const on = el.closest('a')?.dataset.id === id
        return { width: on ? ICON_W : 0, marginRight: on ? ICON_GAP : 0, opacity: on ? 1 : 0 }
      }
      iconTween.current?.kill()
      if (immediate || prefersReducedMotion()) {
        icons.forEach((el) => gsap.set(el, vars(el)))
        syncPill(true)
        return
      }
      icons.forEach((el) => {
        const v = vars(el)
        gsap.to(el, { ...v, duration: 0.4, ease: 'power3.out', overwrite: 'auto' })
        gsap.fromTo(
          el.firstElementChild,
          { scale: v.opacity ? 0.4 : 1, rotation: v.opacity ? -30 : 0 },
          { scale: v.opacity ? 1 : 0.4, rotation: 0, duration: 0.4, ease: 'back.out(2)', overwrite: 'auto' },
        )
      })
      // Follow the layout every frame while the icons resize.
      iconTween.current = gsap.to({}, { duration: 0.42, onUpdate: () => syncPill(), onComplete: () => syncPill() })
    },
    [syncPill],
  )

  useLayoutEffect(() => {
    const p = pill.current!
    quick.current = {
      x: gsap.quickTo(p, 'x', { duration: 0.4, ease: 'power3.out' }),
      w: gsap.quickTo(p, 'width', { duration: 0.4, ease: 'power3.out' }),
    }
    movePill(activeRef.current, true)
    // Fonts can change item widths after first paint.
    document.fonts?.ready.then(() => syncPill(true))
    return () => {
      gsap.killTweensOf(p)
      iconTween.current?.kill()
      quick.current = null
    }
  }, [movePill, syncPill])

  return (
    <header className={`nav${menuOpen ? ' is-open' : ''}`} ref={root}>
      <a
        className="nav__logo"
        href="#top"
        aria-label="Finestra home"
        onClick={(e) => {
          if (scrollToSection('top', prefersReducedMotion())) e.preventDefault()
        }}
      >
        <LogoMark className="nav__logo-mark" />
        <span className="nav__wordmark">Finestra</span>
      </a>

      <nav className="nav__capsule" aria-label="Primary">
        <span className="nav__pill" ref={pill} aria-hidden="true" />
        <ul className="nav__list" ref={list} onMouseLeave={() => movePill(activeRef.current)}>
          {ITEMS.map((item) => (
            <li key={item.id}>
              <a
                ref={(el) => {
                  itemRefs.current[item.id] = el
                }}
                className="nav__item"
                data-id={item.id}
                href={`#${item.target}`}
                aria-current={active === item.id ? 'page' : undefined}
                onMouseEnter={() => movePill(item.id)}
                onFocus={() => movePill(item.id)}
                onBlur={() => movePill(activeRef.current)}
                onClick={(e) => {
                  // Smooth-scroll to the section (the plain #hash link is the
                  // no-JS fallback).
                  if (scrollToSection(item.target, prefersReducedMotion())) e.preventDefault()
                  setActive(item.id)
                  movePill(item.id)
                  setMenuOpen(false)
                }}
              >
                <span className="nav__icon">
                  <item.Icon />
                </span>
                <span className="nav__label">{item.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="nav__right">
        <div className="nav__account">
          {/* Decorative demo account: there is no profile page, so not a link. */}
          <span className="nav__avatar">
            <img loading="lazy" src={avatar} alt="" width={40} height={40} />
          </span>
          <a className="nav__pro" href={ctaMailto('+pro')}>
            <span>+pro</span>
            <DollarCircleIcon />
          </a>
        </div>

        <a className="nav__signin" href={ctaMailto('Sign In')}>
          <span>Sign In</span>
        </a>

        <button
          type="button"
          className="nav__menu-btn"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          onClick={() => toggleMenu(!menuOpen)}
        >
          <span className="nav__menu-bar" />
          <span className="nav__menu-bar" />
          <span className="nav__menu-bar" />
        </button>
      </div>
    </header>
  )
})
