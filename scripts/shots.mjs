// Screenshot + console-error smoke test. Usage: node scripts/shots.mjs [baseUrl] [outDir] [filter]
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
const base = process.argv[2] ?? 'http://localhost:5199/rasika/'
const out = process.argv[3] ?? '/workspace/carnatic/notes/screens'
const filter = process.argv[4]
mkdirSync(out, { recursive: true })
const routes = [
  ['home', '#/'],
  ['artists', '#/artists'],
  ['artist', '#/artists/sanjay-subrahmanyan'],
  ['ragas', '#/ragas'],
  ['raga', '#/ragas/kalyani'],
  ['melakarta', '#/melakarta'],
  ['composers', '#/composers'],
  ['composer', '#/composers/tyagaraja'],
  ['learn-talas', '#/learn?tab=talas'],
  ['learn-concert', '#/learn?tab=concert'],
  ['learn-glossary', '#/learn?tab=glossary'],
  ['journey', '#/journey'],
  ['season', '#/season'],
  ['library', '#/library'],
].filter(([n]) => !filter || n.includes(filter))
const browser = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] })
const errors = []
for (const [label, vp, full] of [['mobile', { width: 390, height: 844 }, false], ['desktop', { width: 1440, height: 900 }, false], ['mobile-full', { width: 390, height: 844 }, true]]) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: label === 'desktop' ? 1 : 2, isMobile: label !== 'desktop', hasTouch: label !== 'desktop', serviceWorkers: 'block' })
  const page = await ctx.newPage()
  page.on('console', (m) => m.type() === 'error' && errors.push(`[${label}] ${page.url()} :: ${m.text()}`))
  page.on('pageerror', (e) => errors.push(`[${label}] ${page.url()} :: PAGEERROR ${e.message}`))
  for (const [name, hash] of routes) {
    await page.goto(base + hash, { waitUntil: 'networkidle' }).catch(() => {})
    await page.waitForTimeout(700)
    await page.screenshot({ path: `${out}/${label}-${name}.png`, fullPage: full })
  }
  await ctx.close()
}
await browser.close()
console.log(errors.length ? errors.join('\n') : 'no console errors')
