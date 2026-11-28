import { useEffect, useRef } from 'react'
import { trackById, thumb, trackArtists, ragaName } from '../data'
import { usePlayer, usePrefs } from '../store/player'
import { useUI } from '../store/ui'
import { yt } from './yt'
import { bg } from './background'

/** retry delays (ms) for nudging the embed back to life while the page is hidden */
const KICKS = [0, 300, 1000, 2500, 5000]
function kickWhileHidden() {
  for (const ms of KICKS) {
    window.setTimeout(() => {
      if (bg.enabled && bg.intent === 'play' && document.visibilityState === 'hidden') yt.kick()
    }, ms)
  }
}

/**
 * Mounted ONCE at the app root and never unmounted: owns the single YouTube iframe.
 * The iframe floats (position: fixed) and is glued to the #np-video-slot element
 * whenever the Now Playing sheet is open; otherwise it parks, invisible, in a corner.
 */
export function PlayerHost() {
  const frameRef = useRef<HTMLDivElement>(null)
  const mountRef = useRef<HTMLDivElement>(null)
  const expanded = usePlayer((s) => s.expanded)
  const isPlaying = usePlayer((s) => s.isPlaying)
  const currentId = usePlayer((s) => s.queue[s.index])
  const errorStreak = useRef(0)

  // mount the player once
  useEffect(() => {
    if (!mountRef.current) return
    const st = usePlayer.getState()
    const cur = st.queue[st.index]
    void yt.mount(
      mountRef.current,
      {
        onState: (state) => {
          const s = usePlayer.getState()
          if (state === 1) {
            errorStreak.current = 0
            s._sync({ isPlaying: true, isBuffering: false, error: null, duration: yt.duration() || s.duration })
            // started from the video's own controls → treat as the user wanting music
            if (bg.intent !== 'play' && !bg.backgrounding) bg.userPlay()
          } else if (state === 3) s._sync({ isBuffering: true })
          else if (state === 2) {
            s._sync({ isPlaying: false, isBuffering: false })
            if (bg.enabled && bg.intent === 'play') {
              if (bg.backgrounding && bg.sinceVisibilityChange < 4000) {
                // iOS / the embed paused us because the page just went to the background. Best effort.
                kickWhileHidden()
              } else if (bg.backgrounding) {
                // a pause long after locking = the user pressed pause (e.g. lock-screen control
                // routed to the video itself): respect it, don't auto-resume on return
                bg.userPause()
              } else if (bg.audioActive && bg.sinceStart < 1500) {
                // The keepalive audio seems to have knocked the video off the audio session on
                // this device. Switch Background play off rather than fight it.
                usePrefs.getState().setBgPlay(false)
                useUI.getState().notify('Background play was interrupting the video here, so it is off. Tap play.')
                bg.userPause()
              } else bg.userPause() // paused from the video's own controls
            }
          } else if (state === 0) {
            s.next(true)
            // auto-advance while hidden: best effort, iOS may refuse to start the next video
            if (document.visibilityState === 'hidden') kickWhileHidden()
          }
          else if (state === 5) s._sync({ isBuffering: false })
        },
        onError: (code) => {
          const s = usePlayer.getState()
          errorStreak.current += 1
          const msg =
            code === -1
              ? 'Could not reach YouTube. Check your connection.'
              : code === 101 || code === 150
                ? 'This recording cannot be played here — skipping.'
                : 'This recording is unavailable — skipping.'
          s._sync({ error: msg, isBuffering: false })
          if (code !== -1 && s.index < s.queue.length - 1 && errorStreak.current <= 3) {
            window.setTimeout(() => usePlayer.getState().next(true), 1400)
          } else s._sync({ isPlaying: false })
        },
      },
      cur ? { id: cur, start: st.position } : undefined,
    )
  }, [])

  // Background play: mirror the persisted toggle into the keepalive module
  const bgPlay = usePrefs((s) => s.bgPlay)
  useEffect(() => {
    bg.setEnabled(bgPlay)
  }, [bgPlay])

  // Background play: when the page is hidden try to keep the embed going; when it comes
  // back, resume if the user had been listening. Only active with the toggle ON.
  useEffect(() => {
    const onHidden = () => {
      bg.noteVisibilityChange()
      if (bg.enabled && bg.intent === 'play') kickWhileHidden()
    }
    const onVisible = () => {
      bg.noteVisibilityChange()
      const s = usePlayer.getState()
      const id = s.queue[s.index]
      if (!bg.enabled || bg.intent !== 'play' || !id) return
      if (yt.state() !== 1) {
        s._sync({ isPlaying: true, error: null })
        yt.play(id, yt.time() || s.position)
      }
      bg.userPlay() // re-arm the keepalive if iOS stopped it (may be refused without a gesture)
    }
    const onVis = () => (document.visibilityState === 'hidden' ? onHidden() : onVisible())
    const onPageShow = () => document.visibilityState === 'visible' && onVisible()
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('pagehide', onHidden)
    window.addEventListener('pageshow', onPageShow)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('pagehide', onHidden)
      window.removeEventListener('pageshow', onPageShow)
    }
  }, [])

  // progress ticker
  useEffect(() => {
    if (!isPlaying) return
    const t = window.setInterval(() => {
      const pos = yt.time()
      const dur = yt.duration()
      if (dur > 0) usePlayer.getState()._tick(pos, dur)
    }, 1000)
    return () => window.clearInterval(t)
  }, [isPlaying])

  // autoplay watchdog: if the browser blocked playback, reflect that in the UI
  useEffect(() => {
    if (!isPlaying || !currentId) return
    const t = window.setTimeout(() => {
      const s = usePlayer.getState()
      if (s.isPlaying && s.isBuffering && yt.ready && yt.time() === 0) {
        s._sync({ isPlaying: false, isBuffering: false, expanded: true, error: 'Tap the video once to start playback.' })
      }
    }, 9000)
    return () => window.clearTimeout(t)
  }, [isPlaying, currentId])

  // glue the floating frame to the slot inside the Now Playing sheet
  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    if (!expanded) {
      frame.style.cssText = ''
      return
    }
    let raf = 0
    const place = () => {
      const slot = document.getElementById('np-video-slot')
      if (slot) {
        const r = slot.getBoundingClientRect()
        frame.style.left = `${r.left}px`
        frame.style.top = `${r.top}px`
        frame.style.width = `${r.width}px`
        frame.style.height = `${r.height}px`
        frame.style.opacity = '1'
        frame.style.pointerEvents = 'auto'
        frame.style.borderRadius = '16px'
        // if the sheet's column scrolls (small phones), clip the floating frame to it
        const box = slot.closest('[data-np-scroll]')?.getBoundingClientRect()
        const top = box ? Math.max(0, box.top - r.top) : 0
        const bottom = box ? Math.max(0, r.bottom - box.bottom) : 0
        frame.style.clipPath = top || bottom ? `inset(${top}px 0 ${bottom}px 0)` : ''
        frame.style.visibility = top + bottom >= r.height ? 'hidden' : ''
      }
      raf = requestAnimationFrame(place)
    }
    raf = requestAnimationFrame(place)
    return () => cancelAnimationFrame(raf)
  }, [expanded])

  // Media Session + document title
  useEffect(() => {
    const t = currentId ? trackById.get(currentId) : undefined
    document.title = t ? `${t.title} · ${trackArtists(t)} — Rasika` : 'Rasika — Carnatic Music'
    if (!('mediaSession' in navigator)) return
    if (!t) {
      navigator.mediaSession.metadata = null
      return
    }
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: t.title,
        artist: trackArtists(t),
        album: ragaName(t.raga_id) ? `Raga ${ragaName(t.raga_id)}` : 'Rasika',
        artwork: [
          { src: thumb(t.id, 'hq'), sizes: '480x360', type: 'image/jpeg' },
          { src: thumb(t.id, 'mq'), sizes: '320x180', type: 'image/jpeg' },
        ],
      })
      const p = () => usePlayer.getState()
      const set = (a: MediaSessionAction, h: MediaSessionActionHandler | null) => {
        try {
          navigator.mediaSession.setActionHandler(a, h)
        } catch {
          /* unsupported action */
        }
      }
      // Always explicit: after iOS pauses the embed our isPlaying may be stale, so a toggle
      // could do the opposite of what the lock-screen button says.
      set('play', () => p().play())
      set('pause', () => p().pause())
      set('previoustrack', () => p().prev())
      set('nexttrack', () => p().next())
      set('seekto', (d) => d.seekTime != null && p().seek(d.seekTime))
      set('seekbackward', (d) => p().seek(Math.max(0, p().position - (d.seekOffset ?? 10))))
      set('seekforward', (d) => p().seek(p().position + (d.seekOffset ?? 10)))
    } catch {
      /* MediaMetadata unsupported */
    }
  }, [currentId])

  useEffect(() => {
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused'
  }, [isPlaying])

  return (
    <div
      ref={frameRef}
      aria-hidden={!expanded}
      className="fixed bottom-0 left-0 z-[70] h-[200px] w-[200px] overflow-hidden bg-black opacity-0 pointer-events-none shadow-lift"
    >
      <div ref={mountRef} className="h-full w-full" />
    </div>
  )
}
