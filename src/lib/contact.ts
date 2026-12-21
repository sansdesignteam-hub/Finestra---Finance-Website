/** Sans Brothers studio contact (SB concept-project credit block, skill G1). */
export const STUDIO_EMAIL = 'hello@sansbrothers.com'
export const STUDIO_URL = 'https://www.sansbrothers.com/'

/** Concept project: every CTA opens an email whose subject names the project and the button. */
export const ctaMailto = (button: string) =>
  `mailto:${STUDIO_EMAIL}?subject=${encodeURIComponent(`Finestra: ${button}`)}`

/** Smooth-scroll to a section by id (instant when reduced motion is on). */
export function scrollToSection(id: string, reduced: boolean) {
  const el = document.getElementById(id)
  if (!el) return false
  const top = id === 'top' ? 0 : el.getBoundingClientRect().top + window.scrollY
  window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' })
  return true
}
