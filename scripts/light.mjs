import { chromium } from 'playwright'
const base = process.argv[2] ?? 'http://localhost:5199/rasika/'
const out = '/workspace/carnatic/notes/screens'
const b = await chromium.launch({ channel: 'chrome' })
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' })
await c.addInitScript(() => localStorage.setItem('rasika-prefs', JSON.stringify({ state: { theme: 'light', likes: [], likedArtists: [], likedRagas: [], journeyDone: {}, saIndex: 2 }, version: 1 })))
const p = await c.newPage()
for (const [n, h] of [['home', '#/'], ['raga', '#/ragas/todi'], ['artists', '#/artists'], ['talas', '#/learn?tab=talas']]) {
  await p.goto(base + h, { waitUntil: 'networkidle' }); await p.waitForTimeout(600)
  await p.screenshot({ path: `${out}/light-${n}.png` })
}
await b.close()
