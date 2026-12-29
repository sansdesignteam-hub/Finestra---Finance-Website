/**
 * Sets --k (stage scale), --stage-x (stage left offset) and html[data-bp].
 * Runs on import, before React renders, so every component sees the right
 * breakpoint from its first effect.
 *  - Desktop: 1440 artboard, scaled to the viewport width: down on narrower
 *    screens, up to 1920 (k = 1.333); wider than that it stays centred.
 *  - Phones (< 768): 390 artboard (src/mobile.css), scaled to fit, capped at 1.3×.
 */
const STAGE_W = 1440
const MOBILE_BP = 768
const MOBILE_W = 390
const MAX_W = 1920

const html = document.documentElement
let lastBp = ''
let lastW = 0

function apply() {
  const w = html.clientWidth
  if (w === lastW) return
  lastW = w
  const mobile = w < MOBILE_BP
  const stage = mobile ? MOBILE_W : STAGE_W
  const k = mobile ? Math.min(w / MOBILE_W, 1.3) : Math.min(w, MAX_W) / STAGE_W
  const bp = mobile ? 'm' : 'd'
  const x = `${(w - stage * k) / 2}px`
  // The inline script in index.html already set these: writing them again would
  // restyle the whole page for nothing.
  if (html.dataset.bp !== bp) html.dataset.bp = bp
  if (html.style.getPropertyValue('--k') !== String(k)) html.style.setProperty('--k', String(k))
  if (html.style.getPropertyValue('--stage-x') !== x) html.style.setProperty('--stage-x', x)
  // Animations are built for one artboard; crossing the breakpoint rebuilds them.
  if (lastBp && lastBp !== bp) window.location.reload()
  lastBp = bp
}

apply()
new ResizeObserver(apply).observe(html)
