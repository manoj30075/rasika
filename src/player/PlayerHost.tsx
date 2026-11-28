import { useEffect, useRef } from 'react'
import { trackById, thumb, trackArtists, ragaName } from '../data'
import { usePlayer } from '../store/player'
import { yt } from './yt'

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
          } else if (state === 3) s._sync({ isBuffering: true })
          else if (state === 2) s._sync({ isPlaying: false, isBuffering: false })
          else if (state === 0) s.next(true)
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
          { src: thumb(t.id, 'mq'), sizes: '320x180', type: 'image/jpeg' },
          { src: thumb(t.id, 'hq'), sizes: '480x360', type: 'image/jpeg' },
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
      set('play', () => !p().isPlaying && p().toggle())
      set('pause', () => p().isPlaying && p().toggle())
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
