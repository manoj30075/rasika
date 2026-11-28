// Background-play feature test. Usage: node scripts/bgplay-test.mjs [baseUrl]
// iPhone 15 profile on WebKit + desktop Chrome. Screenshots → notes/screens/bg-*.png
import { readFileSync } from 'node:fs'
import { chromium, webkit, devices } from 'playwright'

const base = process.argv[2] ?? 'http://localhost:5199/rasika/'
const out = '/workspace/carnatic/notes/screens'
const tracks = JSON.parse(readFileSync(new URL('../src/data/tracks.json', import.meta.url)))
const allIds = (Array.isArray(tracks) ? tracks : tracks.tracks).map((t) => t.id)

let fails = 0
const ok = (cond, msg, extra = '') => {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${msg}${extra ? `  — ${extra}` : ''}`)
  if (!cond) fails++
}
const errorsOf = (page, label) => {
  const errs = []
  page.on('pageerror', (e) => errs.push(`[${label}] PAGEERROR ${e.message}`))
  page.on('console', (m) => {
    if (m.type() !== 'error') return
    const url = m.location()?.url ?? ''
    // errors from inside the cross-origin YouTube iframe / its ads are not ours
    if (/youtube\.com|googlevideo|doubleclick|google\.com|ytimg/.test(url + m.text())) return
    errs.push(`[${label}] ${m.text()}`)
  })
  return errs
}
const keepalive = (page) =>
  page.evaluate(() => {
    const a = document.querySelector('audio[data-rasika-keepalive]')
    return a ? { exists: true, paused: a.paused, loop: a.loop, src: a.src.slice(0, 5) } : { exists: false, paused: true }
  })
const handoffHref = (page, scope) => page.locator(`${scope} a[data-handoff="youtube"]`).first().getAttribute('href')
const idsOf = (href) => new URL(href).searchParams.get('video_ids').split(',')
const playerState = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('rasika-player') ?? '{"state":{}}').state)

// ───────────── iPhone 15 · WebKit ─────────────
{
  const browser = await webkit.launch()
  const ctx = await browser.newContext({ ...devices['iPhone 15'], serviceWorkers: 'block' })
  const page = await ctx.newPage()
  const errs = errorsOf(page, 'iphone')

  await page.goto(base + '#/settings', { waitUntil: 'networkidle' })
  ok((await page.getByTestId('platform-line').textContent()).includes('iPhone'), 'iOS detected from iPhone UA')
  const sw = page.locator('#bg-play-switch')
  ok((await sw.getAttribute('aria-checked')) === 'false', 'Background play is OFF by default')
  await sw.click()
  ok((await sw.getAttribute('aria-checked')) === 'true', 'toggle turns ON')
  await page.reload({ waitUntil: 'networkidle' })
  ok((await page.locator('#bg-play-switch').getAttribute('aria-checked')) === 'true', 'toggle persists across reload')
  ok(!(await keepalive(page)).exists, 'no keepalive audio before any play gesture')
  await page.screenshot({ path: `${out}/bg-settings-ios.png`, fullPage: true })

  // artist page: Play all + handoff
  await page.goto(base + '#/artists/sanjay-subrahmanyan', { waitUntil: 'networkidle' })
  const pageIds = await page.locator('main a[data-handoff="youtube"]').first().getAttribute('href')
  ok(pageIds?.startsWith('https://www.youtube.com/watch_videos?video_ids='), 'artist page has watch_videos handoff', pageIds?.slice(0, 80))
  await page.screenshot({ path: `${out}/bg-artist-ios.png` })
  await page.getByRole('button', { name: 'Play all' }).click()
  await page.waitForTimeout(600)
  const ka = await keepalive(page)
  ok(ka.exists && !ka.paused && ka.loop, 'keepalive audio started by the Play-all gesture (toggle on)', JSON.stringify(ka))
  const st = await playerState(page)
  ok(idsOf(pageIds).join() === st.queue.slice(0, 50).join(), 'artist handoff order == queue order (first 50)')
  await page.waitForTimeout(4000)
  const meta = await page.evaluate(() => {
    const m = navigator.mediaSession?.metadata
    return m ? { title: m.title, artist: m.artist, album: m.album, art: m.artwork.map((a) => a.src) } : null
  })
  const cur = tracks.find?.((t) => t.id === st.queue[st.index]) ?? (tracks.tracks ?? []).find((t) => t.id === st.queue[st.index])
  ok(meta && meta.title === cur.title, 'mediaSession metadata title = actual track', JSON.stringify(meta))
  ok(meta && meta.art[0] === `https://i.ytimg.com/vi/${cur.id}/hqdefault.jpg`, 'mediaSession artwork = hqdefault thumbnail')

  // mini-player "Show video" control → Now Playing with coach-mark
  ok(await page.getByRole('button', { name: 'Show video / Fullscreen' }).isVisible(), 'mini-player has Show video / Fullscreen control')
  await page.getByRole('button', { name: 'Show video / Fullscreen' }).click()
  await page.waitForTimeout(1200)
  ok(await page.getByTestId('bg-guide').isVisible(), 'iOS coach-mark visible in Now Playing')
  const iframeAttrs = await page.evaluate(() => {
    const f = document.querySelector('iframe')
    return { src: f?.src ?? '', allow: f?.getAttribute('allow') ?? '', afs: f?.hasAttribute('allowfullscreen') }
  })
  ok(/fs=1/.test(iframeAttrs.src) && /playsinline=1/.test(iframeAttrs.src), 'embed has fs=1 and playsinline=1', iframeAttrs.src.slice(0, 160))
  ok(iframeAttrs.afs, 'iframe allowfullscreen', iframeAttrs.allow)
  await page.screenshot({ path: `${out}/bg-nowplaying-ios.png` })

  const npHref = await handoffHref(page, '[role="dialog"][aria-label="Now playing"]')
  let s2 = await playerState(page)
  ok(idsOf(npHref)[0] === s2.queue[s2.index], 'Now Playing handoff: current track first')

  // next → current-first + wrap-around ordering
  await page.getByRole('button', { name: 'Next' }).last().click()
  await page.waitForTimeout(1500)
  s2 = await playerState(page)
  const href2 = await handoffHref(page, '[role="dialog"][aria-label="Now playing"]')
  const exp2 = [...s2.queue.slice(s2.index), ...s2.queue.slice(0, s2.index)].slice(0, 50)
  ok(s2.index === 1 && idsOf(href2).join() === exp2.join(), 'after Next: handoff = current, rest, then earlier (wrap)', `index ${s2.index}`)

  // more options
  await page.getByRole('button', { name: 'More listening options' }).click()
  await page.waitForTimeout(300)
  const music = await page.locator('a[href^="https://music.youtube.com/watch?v="]').getAttribute('href')
  ok(music === `https://music.youtube.com/watch?v=${s2.queue[s2.index]}`, 'YouTube Music link for current track', music)
  ok(await page.getByRole('button', { name: /Copy queue link/ }).isVisible(), 'Copy queue link present')
  await page.screenshot({ path: `${out}/bg-nowplaying-more-ios.png` })

  // pause → keepalive stops
  await page.getByRole('dialog', { name: 'Now playing' }).getByRole('button', { name: /^(Pause|Play)$/ }).click()
  await page.waitForTimeout(800)
  const s3 = await playerState(page)
  const ka2 = await keepalive(page)
  ok(ka2.paused, 'keepalive audio stops when the user pauses', JSON.stringify({ ka2, isPlayingPersisted: s3.isPlaying }))

  // play again → keepalive resumes
  await page.getByRole('dialog', { name: 'Now playing' }).getByRole('button', { name: 'Play', exact: true }).click()
  await page.waitForTimeout(600)
  ok(!(await keepalive(page)).paused, 'keepalive resumes on play')

  // handoff click pauses embedded player + keepalive (block the actual navigation)
  await ctx.route('https://www.youtube.com/watch_videos**', (r) => r.fulfill({ status: 200, body: 'handoff' }))
  const popupP = page.waitForEvent('popup', { timeout: 5000 }).catch(() => null)
  await page.getByRole('dialog', { name: 'Now playing' }).locator('a[data-handoff="youtube"]').first().click()
  const popup = await popupP
  ok(!!popup, 'handoff opens a new tab (target=_blank)', popup?.url().slice(0, 70))
  await popup?.close()
  await page.waitForTimeout(500)
  ok((await keepalive(page)).paused, 'handoff pauses the keepalive')
  ok(await page.getByRole('dialog', { name: 'Now playing' }).getByRole('button', { name: 'Play', exact: true }).isVisible(), 'handoff pauses the embedded player (UI shows Play)')

  // queue panel
  await page.getByRole('button', { name: 'Toggle queue' }).click()
  await page.waitForTimeout(500)
  await page.screenshot({ path: `${out}/bg-queue-ios.png` })
  ok(await page.getByRole('dialog', { name: 'Now playing' }).getByText('Play in YouTube').last().isVisible(), 'queue panel has Play in YouTube')
  await page.getByRole('button', { name: 'Toggle queue' }).click()

  // collapse coach-mark persists
  await page.getByRole('button', { name: 'Hide steps' }).click()
  ok(await page.getByTestId('bg-guide-collapsed').isVisible(), 'coach-mark collapses')
  await page.getByRole('button', { name: 'Close now playing' }).click()

  // 60-track queue → max 50, current first, wrap
  const q60 = allIds.slice(0, 60)
  await page.evaluate((q) => {
    const raw = JSON.parse(localStorage.getItem('rasika-player'))
    raw.state = { ...raw.state, queue: q, index: 5, position: 200, duration: 600 }
    localStorage.setItem('rasika-player', JSON.stringify(raw))
  }, q60)
  await page.reload({ waitUntil: 'networkidle' })
  await page.getByRole('button', { name: /Open now playing/ }).click()
  await page.waitForTimeout(1000)
  const h60 = idsOf(await handoffHref(page, '[role="dialog"][aria-label="Now playing"]'))
  ok(h60.length === 50 && h60[0] === q60[5] && h60[49] === q60[54], 'queue of 60 → 50 ids, current (index 5) first', `${h60.length} ids, first=${h60[0]}`)
  await page.getByRole('button', { name: 'More listening options' }).click()
  const tHref = await page.locator('a[href*="watch?v="][href*="&t="]').getAttribute('href').catch(() => null)
  ok(tHref === `https://www.youtube.com/watch?v=${q60[5]}&t=200s`, 'single-track link starts at current position', tHref ?? 'missing')
  await page.getByRole('button', { name: 'Close now playing' }).click()

  // simulated hide/show: must not throw; with intent=play it should try to resume
  await page.evaluate(() => {
    const set = (v) => Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v })
    set('hidden'); document.dispatchEvent(new Event('visibilitychange'))
    set('visible'); document.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new PageTransitionEvent('pageshow'))
  })
  await page.waitForTimeout(500)

  // toggle OFF → no keepalive on play
  await page.goto(base + '#/settings', { waitUntil: 'networkidle' })
  await page.locator('#bg-play-switch').click()
  ok((await page.locator('#bg-play-switch').getAttribute('aria-checked')) === 'false', 'toggle OFF')
  await page.goto(base + '#/ragas/kalyani', { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Play all' }).click()
  await page.waitForTimeout(600)
  ok((await keepalive(page)).paused, 'toggle OFF → Play all does not start keepalive')
  ok(!(await page.getByRole('button', { name: 'Show video / Fullscreen' }).isVisible()), 'toggle OFF → no Show video control')
  await page.screenshot({ path: `${out}/bg-raga-ios.png` })
  await page.goto(base + '#/journey', { waitUntil: 'networkidle' })
  await page.waitForTimeout(800)
  ok((await page.locator('main a[data-handoff="youtube"]').count()) > 0, 'journey step has Play in YouTube')
  await page.screenshot({ path: `${out}/bg-journey-ios.png` })

  // More sheet lists Settings
  await page.getByRole('button', { name: 'More' }).click()
  await page.waitForTimeout(500)
  ok(await page.getByRole('dialog', { name: 'More sections' }).getByRole('link', { name: 'Settings' }).isVisible(), 'More sheet links to Settings')
  await page.screenshot({ path: `${out}/bg-more-ios.png` })

  ok(errs.length === 0, 'no console/page errors (iPhone)', errs.join(' | '))
  await browser.close()
}

// ───────────── iPad (desktop UA + touch) detection ─────────────
{
  const browser = await webkit.launch()
  const ctx = await browser.newContext({ ...devices['iPad Pro 11'], userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15', serviceWorkers: 'block' })
  // Playwright's Linux WebKit reports maxTouchPoints=0 even with hasTouch; a real iPad reports 5.
  await ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { get: () => 5 }))
  const page = await ctx.newPage()
  await page.goto(base + '#/settings', { waitUntil: 'networkidle' })
  ok((await page.getByTestId('platform-line').textContent()).includes('iPhone / iPad'), 'iPadOS desktop-UA detected via maxTouchPoints (stubbed to 5)')
  await browser.close()
}

// ───────────── Desktop · Chrome ─────────────
{
  const browser = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] })
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' })
  const page = await ctx.newPage()
  const errs = errorsOf(page, 'desktop')
  await page.goto(base + '#/settings', { waitUntil: 'networkidle' })
  ok((await page.locator('#bg-play-switch').getAttribute('aria-checked')) === 'false', 'desktop: Background play OFF by default')
  ok(!(await page.getByTestId('platform-line').textContent()).includes('iPhone'), 'desktop: not detected as iOS')
  await page.screenshot({ path: `${out}/bg-settings-desktop.png` })
  await page.goto(base + '#/ragas/kalyani', { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Play all' }).click()
  await page.waitForTimeout(8000)
  const s = await playerState(page)
  ok(!(await keepalive(page)).exists, 'desktop: no keepalive audio element when toggle off')
  ok(s.position > 0 || (await page.getByRole('button', { name: 'Pause', exact: true }).first().isVisible()), 'desktop: playback runs', `pos ${s.position}`)
  ok(!(await page.getByRole('button', { name: 'Show video / Fullscreen' }).isVisible()), 'desktop: no Show video control (toggle off)')
  await page.screenshot({ path: `${out}/bg-raga-desktop.png` })
  await page.getByRole('button', { name: /Open now playing/ }).click()
  await page.waitForTimeout(1500)
  ok(!(await page.getByTestId('bg-guide').isVisible().catch(() => false)), 'desktop: no iOS coach-mark')
  await page.screenshot({ path: `${out}/bg-nowplaying-desktop.png` })
  const before = (await playerState(page)).index
  await page.getByRole('button', { name: 'Next' }).last().click()
  await page.waitForTimeout(6000)
  const after = await playerState(page)
  ok(after.index === before + 1 && after.position > 0, 'desktop: Next advances and plays', `idx ${before}→${after.index}, pos ${after.position}`)
  await page.getByRole('button', { name: /^Remove .* from queue$/ }).nth(3).click()
  const after2 = await playerState(page)
  ok(after2.queue.length === after.queue.length - 1, 'desktop: remove from queue')
  await page.getByRole('dialog', { name: 'Now playing' }).getByRole('button', { name: 'Pause', exact: true }).click()
  await page.waitForTimeout(1500)
  const p1 = (await playerState(page)).position
  await page.waitForTimeout(2000)
  ok((await playerState(page)).position === p1, 'desktop: pause holds position')
  ok(errs.length === 0, 'no console/page errors (desktop)', errs.join(' | '))
  await browser.close()
}

console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED')
process.exit(fails ? 1 : 0)
