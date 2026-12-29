/**
 * Last build step: writes the rendered page into dist/index.html and inlines the
 * stylesheet, so the first paint needs neither JavaScript nor a second request.
 */
import { readFileSync, rmSync, writeFileSync } from 'node:fs'

const { render } = await import('../dist-ssr/entry-server.js')
const file = 'dist/index.html'
let html = readFileSync(file, 'utf8')

const link = html.match(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/)
if (!link) throw new Error('prerender: stylesheet link not found')
if (!html.includes('<!--app-->')) throw new Error('prerender: <!--app--> placeholder not found')
const css = readFileSync(`dist${link[1]}`, 'utf8')

const app = await render()
html = html
  .replace(link[0], () => `<style>${css}</style>`)
  .replace('<!--app-->', () => app)
  // The HTML paints by itself: download the script at low priority and only run
  // it once that first frame is on screen.
  .replace(
    /<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/,
    (_, src) =>
      `<link rel="modulepreload" fetchpriority="low" crossorigin href="${src}">` +
      `<script>requestAnimationFrame(function(){setTimeout(function(){import('${src}')})})</script>`,
  )
if (app.includes('<!--$?-->') || app.includes('<!--$!-->')) throw new Error('prerender: a section was not rendered')
writeFileSync(file, html)
rmSync('dist-ssr', { recursive: true })
console.log(`prerendered ${file} (${(html.length / 1024).toFixed(0)} kB)`)
