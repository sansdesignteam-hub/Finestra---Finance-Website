/**
 * Keyboard access to not-yet-revealed content (rule A2).
 *
 * Scroll reveals hide blocks with GSAP `autoAlpha: 0` (visibility: hidden),
 * which also removes their links and buttons from the Tab order until the
 * visitor scrolls there. Once someone navigates with Tab, `html.kbd` makes
 * those blocks focusable again (they stay transparent); focusing one scrolls
 * it into view, which plays its reveal as usual.
 */
const root = document.documentElement

window.addEventListener(
  'keydown',
  (e) => {
    if (e.key === 'Tab') root.classList.add('kbd')
  },
  true,
)
window.addEventListener('pointerdown', () => root.classList.remove('kbd'), true)

// The footer layer is fixed to the viewport while the CTA scrolls over it, so
// focusing a footer link does not scroll the page: uncover it explicitly.
document.addEventListener('focusin', (e) => {
  if (!root.classList.contains('kbd')) return
  const target = e.target as Element
  if (!target.closest?.('.cf-foot')) return
  const end = document.documentElement.scrollHeight - window.innerHeight
  if (window.scrollY < end - 2) window.scrollTo({ top: end, behavior: 'auto' })
})
