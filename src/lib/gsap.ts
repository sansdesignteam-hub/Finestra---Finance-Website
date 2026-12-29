import { gsap } from 'gsap'
import { Flip } from 'gsap/Flip'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'

gsap.registerPlugin(ScrollTrigger, SplitText, Flip)
// Reloads always start at the hero: ScrollTrigger would otherwise put the
// browser's own scroll restoration back to 'auto'.
if (typeof window !== 'undefined') ScrollTrigger.clearScrollMemory('manual')

export { gsap, Flip, ScrollTrigger, SplitText }

export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const canHover = (): boolean =>
  typeof window !== 'undefined' &&
  window.matchMedia('(hover: hover) and (pointer: fine)').matches

/** Every animated hero component exposes an `intro()` timeline factory. */
export interface IntroHandle {
  intro: () => gsap.core.Timeline
}

/** Formats a number as US currency with two decimals. */
const money = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const formatMoney = (value: number): string => money.format(value)
