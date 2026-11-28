/**
 * Singleton controller around ONE YouTube IFrame player.
 * The store calls these methods synchronously inside click handlers so that
 * mobile browsers treat playback as user-initiated.
 */

type Listener = {
  onState?: (state: number) => void
  onError?: (code: number) => void
  onReady?: () => void
}

let player: YT.Player | null = null
let ready = false
let apiPromise: Promise<void> | null = null
let pending: { id: string; start: number; autoplay: boolean } | null = null
let listener: Listener = {}
let loadedId: string | null = null

function loadApi(): Promise<void> {
  if (apiPromise) return apiPromise
  apiPromise = new Promise<void>((resolve, reject) => {
    if (window.YT?.Player) return resolve()
    const prev = (window as unknown as { onYouTubeIframeAPIReady?: () => void }).onYouTubeIframeAPIReady
    ;(window as unknown as { onYouTubeIframeAPIReady?: () => void }).onYouTubeIframeAPIReady = () => {
      prev?.()
      resolve()
    }
    const s = document.createElement('script')
    s.src = 'https://www.youtube.com/iframe_api'
    s.async = true
    s.onerror = () => {
      apiPromise = null
      reject(new Error('YouTube API failed to load'))
    }
    document.head.appendChild(s)
  })
  return apiPromise
}

export const yt = {
  /** Mount the player into the given element (called once, from the root PlayerHost). */
  async mount(el: HTMLElement, l: Listener, initial?: { id: string; start: number }) {
    listener = l
    if (player) return
    try {
      await loadApi()
    } catch {
      l.onError?.(-1)
      return
    }
    if (player) return
    const first = pending ?? (initial ? { ...initial, autoplay: false } : null)
    player = new YT.Player(el, {
      width: '100%',
      height: '100%',
      ...(first ? { videoId: first.id } : {}),
      host: 'https://www.youtube.com',
      playerVars: {
        autoplay: first?.autoplay ? 1 : 0,
        ...(first && first.start > 1 ? { start: Math.floor(first.start) } : {}),
        playsinline: 1,
        rel: 0,
        modestbranding: 1,
        controls: 1,
        enablejsapi: 1,
        origin: window.location.origin,
      },
      events: {
        onReady: () => {
          ready = true
          loadedId = first?.id ?? null
          const p = pending
          pending = null
          if (p && p.id !== loadedId) {
            if (p.autoplay) player?.loadVideoById({ videoId: p.id, startSeconds: p.start })
            else player?.cueVideoById({ videoId: p.id, startSeconds: p.start })
            loadedId = p.id
          } else if (p?.autoplay) player?.playVideo()
          listener.onReady?.()
        },
        onStateChange: (e) => listener.onState?.(e.data),
        onError: (e) => listener.onError?.(e.data),
      },
    })
  },
  get ready() {
    return ready
  },
  load(id: string, start = 0) {
    if (!ready || !player) {
      pending = { id, start, autoplay: true }
      return
    }
    loadedId = id
    player.loadVideoById({ videoId: id, startSeconds: start })
  },
  cue(id: string, start = 0) {
    if (!ready || !player) {
      pending = { id, start, autoplay: false }
      return
    }
    loadedId = id
    player.cueVideoById({ videoId: id, startSeconds: start })
  },
  /** Resume playback of `id`; loads it first if the player currently holds something else. */
  play(id: string, start = 0) {
    if (!ready || !player) {
      pending = { id, start, autoplay: true }
      return
    }
    if (loadedId !== id) return this.load(id, start)
    const st = player.getPlayerState?.()
    if (st === YT.PlayerState.CUED || st === YT.PlayerState.UNSTARTED) {
      player.loadVideoById({ videoId: id, startSeconds: start })
    } else player.playVideo()
  },
  pause() {
    pending = pending ? { ...pending, autoplay: false } : null
    if (ready) player?.pauseVideo()
  },
  stop() {
    pending = null
    if (ready) player?.stopVideo()
    loadedId = null
  },
  seek(s: number) {
    if (ready) player?.seekTo(s, true)
  },
  time(): number {
    try {
      return (ready && player?.getCurrentTime?.()) || 0
    } catch {
      return 0
    }
  },
  duration(): number {
    try {
      return (ready && player?.getDuration?.()) || 0
    } catch {
      return 0
    }
  },
}
