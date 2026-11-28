/**
 * "Background play" keepalive — BEST EFFORT, mainly for iOS Safari / home-screen PWA.
 *
 * What it does when the user has switched Background play ON:
 *  - Plays a tiny looping, near-silent WAV through an <audio> element, started inside the
 *    user's tap (so the browser allows it). The page then owns an audio session, and the
 *    lock-screen / Control Center "Now Playing" widget is driven by OUR Media Session
 *    (metadata = the real track, handlers = drive the YouTube player and the queue).
 *  - Remembers whether the user *wants* music playing ("intent"), separately from what the
 *    YouTube player is actually doing, so that when iOS pauses the embed on lock / home we
 *    can (a) try playVideo() again and (b) resume when the page is visible again.
 *
 * What it can NOT do: WebKit pauses media in backgrounded pages and the YouTube embed
 * listens to visibilitychange itself. A web page cannot override that (Brave had to patch
 * WebKit). So on iOS this may simply not keep the music going — the reliable route for a
 * YouTube Premium user is the "Play in YouTube" handoff. See ScreenOffHelp.
 *
 * Nothing here runs unless the toggle is ON; with it OFF the app behaves exactly as before.
 */

type Intent = 'play' | 'pause'

let enabled = false
let intent: Intent = 'pause'
let audio: HTMLAudioElement | null = null
let audioUrl: string | null = null
let startedAt = 0
let lastVisibilityChange = 0

/** 1 s of 8 kHz mono 16-bit PCM with ±1 LSB dither (≈ −90 dBFS): inaudible but not digital zero. */
function makeSilentWavUrl(): string {
  const rate = 8000
  const samples = rate
  const buf = new ArrayBuffer(44 + samples * 2)
  const v = new DataView(buf)
  const str = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)))
  str(0, 'RIFF')
  v.setUint32(4, 36 + samples * 2, true)
  str(8, 'WAVE')
  str(12, 'fmt ')
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true) // PCM
  v.setUint16(22, 1, true) // mono
  v.setUint32(24, rate, true)
  v.setUint32(28, rate * 2, true)
  v.setUint16(32, 2, true)
  v.setUint16(34, 16, true)
  str(36, 'data')
  v.setUint32(40, samples * 2, true)
  for (let i = 0; i < samples; i++) v.setInt16(44 + i * 2, i % 2 ? 1 : -1, true)
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }))
}

function ensureAudio(): HTMLAudioElement {
  if (audio) return audio
  audioUrl ??= makeSilentWavUrl()
  const a = document.createElement('audio')
  a.src = audioUrl
  a.loop = true
  a.preload = 'auto'
  a.volume = 0.05 // ignored on iOS (hardware volume only) — the samples themselves are inaudible
  a.setAttribute('playsinline', '')
  a.setAttribute('aria-hidden', 'true')
  a.dataset.rasikaKeepalive = ''
  a.style.display = 'none'
  document.body.appendChild(a)
  audio = a
  return a
}

function startAudio() {
  if (typeof document === 'undefined') return
  const a = ensureAudio()
  if (!a.paused) return
  startedAt = Date.now()
  // Must be called synchronously inside a user gesture the first time; later calls may be rejected.
  a.play().catch(() => {
    /* autoplay policy rejected it — nothing to do, the YouTube player is unaffected */
  })
}

function stopAudio() {
  if (audio && !audio.paused) audio.pause()
}

export const bg = {
  get enabled() {
    return enabled
  },
  get intent() {
    return intent
  },
  /** true while the silent keepalive <audio> is actually playing */
  get audioActive() {
    return !!audio && !audio.paused
  },
  /** ms since the keepalive audio was last started */
  get sinceStart() {
    return Date.now() - startedAt
  },
  setEnabled(v: boolean, playingNow = false) {
    enabled = v
    if (!v) stopAudio()
    else if (playingNow) startAudio() // called from the toggle's click → still a user gesture
  },
  /** The user (or the queue) asked for music. Call synchronously from the click handler. */
  userPlay() {
    intent = 'play'
    if (enabled) startAudio()
  },
  /** The user paused, or the queue finished. The keepalive must never outlive the music. */
  userPause() {
    intent = 'pause'
    stopAudio()
  },
  noteVisibilityChange() {
    lastVisibilityChange = Date.now()
  },
  /** ms since the page last became hidden/visible */
  get sinceVisibilityChange() {
    return Date.now() - lastVisibilityChange
  },
  /** Is the page hidden, or did it change visibility a moment ago (iframe events can race)? */
  get backgrounding() {
    return document.visibilityState === 'hidden' || Date.now() - lastVisibilityChange < 1000
  },
}
