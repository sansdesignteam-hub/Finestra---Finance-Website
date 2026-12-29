import { useLayoutEffect, useRef } from 'react'
import { gsap, prefersReducedMotion, type IntroHandle } from '../../lib/gsap'

import { onSiteReady, PRELOADER_FAILSAFE_MS } from '../../lib/siteReady'
import { AmbientGradient } from './AmbientGradient'
import { EmailSignup } from './EmailSignup'
import { FinancialCardTrack } from './FinancialCardTrack'
import { FloatingLabels } from './FloatingLabels'
import { HeroBackground } from './HeroBackground'
import { HeroHeadline } from './HeroHeadline'
import { Navigation } from './Navigation'
import { SocialProof } from './SocialProof'
import './HeroSection.css'

/** Figma baseline: the hero is laid out on a 1440px stage. */

/**
 * Master entrance timeline (seconds):
 * 0.00 background · 0.10 nav · 0.30/0.50/0.70 SMART/MONEY/WORK · 0.95 labels
 * 1.10 signup + social proof · 1.25 cards (internals ≈2.1–3.6) · ≈3.6 done.
 */
const CUE = {
  background: 0,
  nav: 0.1,
  headline: 0.3,
  labels: 0.95,
  signup: 1.1,
  proof: 1.15,
  cards: 1.25,
} as const

export function HeroSection() {
  const root = useRef<HTMLElement>(null)
  const bg = useRef<IntroHandle>(null)
  const nav = useRef<IntroHandle>(null)
  const headline = useRef<IntroHandle>(null)
  const labels = useRef<IntroHandle>(null)
  const signup = useRef<IntroHandle>(null)
  const proof = useRef<IntroHandle>(null)
  const cards = useRef<IntroHandle>(null)


  // One centralised timeline drives every entrance.
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return
    let master: gsap.core.Timeline | undefined
    const ctx = gsap.context(() => {
      // Built now (sets every start state under the preloader), played once it clears.
      master = gsap.timeline({ paused: true, defaults: { overwrite: 'auto' } })
      master
        .add(bg.current!.intro(), CUE.background)
        .add(nav.current!.intro(), CUE.nav)
        .add(headline.current!.intro(), CUE.headline)
        .add(labels.current!.intro(), CUE.labels)
        .add(signup.current!.intro(), CUE.signup)
        .add(proof.current!.intro(), CUE.proof)
        .add(cards.current!.intro(), CUE.cards)
      // Phase 02 transition: the dashboard cards drift up slightly as the hero
      // scrolls away (scrubbed, no pinning). y = 0 at scroll 0 → resting state intact.
      // Not on phones: the social proof sits right above the cards there, and the
      // drift pushed the card titles over it.
      if (document.documentElement.dataset.bp !== 'm') {
        gsap.fromTo(
          '.track',
          { y: 0 },
          {
            y: -56,
            ease: 'none',
            immediateRender: false,
            scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: 1.2 },
          },
        )
      }
      if (import.meta.env.DEV) {
        ;(window as unknown as { __heroTl: gsap.core.Timeline }).__heroTl = master
      }
    }, root)
    const offReady = onSiteReady(() => {
      // The failsafe already revealed the static page: don't hide it to replay the intro.
      if (performance.now() > PRELOADER_FAILSAFE_MS) master?.progress(1)
      else master?.play()
    })
    return () => {
      offReady()
      ctx.revert()
    }
  }, [])

  return (
    <section className="hero" id="top" ref={root} aria-label="Finestra — Smart Money Work">
      <HeroBackground ref={bg} />
      <AmbientGradient />
      <div className="hero__stage">
        <Navigation ref={nav} />
        <HeroHeadline ref={headline} />
        <FloatingLabels ref={labels} />
        <EmailSignup ref={signup} />
        <SocialProof ref={proof} />
        <FinancialCardTrack ref={cards} />
      </div>
    </section>
  )
}
