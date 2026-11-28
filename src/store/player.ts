import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { trackById } from '../data'
import type { Track } from '../types'
import { yt } from '../player/yt'
import { bg } from '../player/background'

export type RepeatMode = 'off' | 'all' | 'one'

interface PlayerState {
  /** queue of YouTube ids, in play order */
  queue: string[]
  index: number
  /** label for what is playing, e.g. "Raga · Kalyani" */
  context: string | null
  isPlaying: boolean
  isBuffering: boolean
  position: number
  duration: number
  shuffle: boolean
  repeat: RepeatMode
  expanded: boolean
  error: string | null
  /** id → last known position, for "Continue listening" */
  history: { id: string; position: number; duration: number; at: number }[]

  playQueue: (ids: string[], startIndex?: number, context?: string | null) => void
  playTrack: (id: string, context?: string | null) => void
  playNext: (id: string) => void
  addToQueue: (id: string) => void
  removeAt: (i: number) => void
  move: (from: number, to: number) => void
  setQueueOrder: (ids: string[]) => void
  clearQueue: () => void
  jumpTo: (i: number) => void
  toggle: () => void
  /** explicit play / pause (Media Session handlers, handoff) */
  play: () => void
  pause: () => void
  next: (auto?: boolean) => void
  prev: () => void
  seek: (seconds: number) => void
  toggleShuffle: () => void
  cycleRepeat: () => void
  setExpanded: (v: boolean) => void
  resume: (id: string) => void
  _sync: (p: Partial<PlayerState>) => void
  _tick: (position: number, duration: number) => void
}

const valid = (ids: string[]) => ids.filter((id) => trackById.has(id))

function shuffled<T>(a: T[]): T[] {
  const b = a.slice()
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}

export const usePlayer = create<PlayerState>()(
  persist(
    (set, get) => ({
      queue: [],
      index: 0,
      context: null,
      isPlaying: false,
      isBuffering: false,
      position: 0,
      duration: 0,
      shuffle: false,
      repeat: 'off',
      expanded: false,
      error: null,
      history: [],

      playQueue: (ids, startIndex = 0, context = null) => {
        let list = valid(ids)
        if (!list.length) return
        let idx = Math.min(Math.max(0, startIndex), list.length - 1)
        if (get().shuffle && list.length > 1) {
          const first = list[idx]
          list = [first, ...shuffled(list.filter((_, i) => i !== idx))]
          idx = 0
        }
        set({ queue: list, index: idx, context, position: 0, duration: 0, error: null, isPlaying: true, isBuffering: true })
        bg.userPlay()
        yt.load(list[idx], 0)
      },
      playTrack: (id, context = null) => {
        const { queue, index } = get()
        if (!trackById.has(id)) return
        if (queue[index] === id) {
          set({ error: null })
          bg.userPlay()
          yt.play(id, get().position)
          return
        }
        const existing = queue.indexOf(id)
        if (existing !== -1) return get().jumpTo(existing)
        // insert after current and play it, keeping the rest of the queue
        const q = queue.slice()
        const at = queue.length ? index + 1 : 0
        q.splice(at, 0, id)
        set({ queue: q, index: at, context: context ?? get().context, position: 0, duration: 0, error: null, isPlaying: true, isBuffering: true })
        bg.userPlay()
        yt.load(id, 0)
      },
      playNext: (id) => {
        if (!trackById.has(id)) return
        const { queue, index } = get()
        if (!queue.length) return get().playQueue([id])
        if (queue[index] === id) return
        const q = queue.slice()
        const cur = q[index]
        const existing = q.indexOf(id)
        if (existing !== -1) q.splice(existing, 1)
        const ci = q.indexOf(cur)
        q.splice(ci + 1, 0, id)
        set({ queue: q, index: ci })
      },
      addToQueue: (id) => {
        if (!trackById.has(id)) return
        const { queue } = get()
        if (!queue.length) return get().playQueue([id])
        if (queue.includes(id)) return
        set({ queue: [...queue, id] })
      },
      removeAt: (i) => {
        const { queue, index } = get()
        if (i < 0 || i >= queue.length) return
        const q = queue.slice()
        q.splice(i, 1)
        if (!q.length) {
          yt.stop()
          bg.userPause()
          set({ queue: [], index: 0, isPlaying: false, position: 0, duration: 0, expanded: false })
          return
        }
        if (i === index) {
          const ni = Math.min(index, q.length - 1)
          set({ queue: q, index: ni, position: 0, duration: 0 })
          if (get().isPlaying) yt.load(q[ni], 0)
          else yt.cue(q[ni], 0)
        } else set({ queue: q, index: i < index ? index - 1 : index })
      },
      move: (from, to) => {
        const { queue, index } = get()
        if (from === to || from < 0 || to < 0 || from >= queue.length || to >= queue.length) return
        const cur = queue[index]
        const q = queue.slice()
        const [m] = q.splice(from, 1)
        q.splice(to, 0, m)
        set({ queue: q, index: q.indexOf(cur) })
      },
      setQueueOrder: (ids) => {
        const { queue, index } = get()
        const cur = queue[index]
        if (ids.length !== queue.length) return
        set({ queue: ids, index: Math.max(0, ids.indexOf(cur)) })
      },
      clearQueue: () => {
        const { queue, index } = get()
        const cur = queue[index]
        set({ queue: cur ? [cur] : [], index: 0 })
      },
      jumpTo: (i) => {
        const { queue } = get()
        if (i < 0 || i >= queue.length) return
        set({ index: i, position: 0, duration: 0, error: null, isPlaying: true, isBuffering: true })
        bg.userPlay()
        yt.load(queue[i], 0)
      },
      toggle: () => (get().isPlaying ? get().pause() : get().play()),
      play: () => {
        const { queue, index, position } = get()
        const id = queue[index]
        if (!id) return
        set({ isPlaying: true, error: null })
        bg.userPlay()
        yt.play(id, position)
      },
      pause: () => {
        bg.userPause()
        yt.pause()
        set({ isPlaying: false })
      },
      next: (auto = false) => {
        const { queue, index, repeat } = get()
        if (!queue.length) return
        if (auto && repeat === 'one') {
          set({ position: 0 })
          bg.userPlay()
          yt.load(queue[index], 0)
          return
        }
        let ni = index + 1
        if (ni >= queue.length) {
          if (repeat === 'all' || !auto) ni = 0
          else {
            set({ isPlaying: false, position: 0 })
            bg.userPause() // queue finished: the keepalive must not outlive the music
            yt.cue(queue[index], 0)
            return
          }
        }
        if (ni === index && queue.length === 1) {
          set({ position: 0 })
          bg.userPlay()
          yt.load(queue[index], 0)
          return
        }
        get().jumpTo(ni)
      },
      prev: () => {
        const { queue, index, position } = get()
        if (!queue.length) return
        if (position > 5 || index === 0) {
          set({ position: 0 })
          yt.seek(0)
          return
        }
        get().jumpTo(index - 1)
      },
      seek: (seconds) => {
        set({ position: seconds })
        yt.seek(seconds)
      },
      toggleShuffle: () => {
        const { shuffle, queue, index } = get()
        if (!shuffle && queue.length > 2) {
          const head = queue.slice(0, index + 1)
          set({ shuffle: true, queue: [...head, ...shuffled(queue.slice(index + 1))] })
        } else set({ shuffle: !shuffle })
      },
      cycleRepeat: () => set({ repeat: get().repeat === 'off' ? 'all' : get().repeat === 'all' ? 'one' : 'off' }),
      setExpanded: (v) => set({ expanded: v }),
      resume: (id) => {
        const h = get().history.find((x) => x.id === id)
        const { queue } = get()
        const start = h && h.duration && h.position < h.duration - 15 ? h.position : 0
        const existing = queue.indexOf(id)
        if (existing !== -1) set({ index: existing })
        else set({ queue: [id, ...queue.filter((q) => q !== id)], index: 0 })
        set({ position: start, duration: h?.duration ?? 0, error: null, isPlaying: true, isBuffering: true })
        bg.userPlay()
        yt.load(id, start)
      },
      _sync: (p) => set(p),
      _tick: (position, duration) => {
        const { queue, index, history } = get()
        const id = queue[index]
        if (!id) return
        const patch: Partial<PlayerState> = { position, duration }
        // record history every ~5s of progress
        const top = history[0]
        if (position > 3 && (!top || top.id !== id || Math.abs(top.position - position) >= 5)) {
          patch.history = [{ id, position, duration, at: Date.now() }, ...history.filter((h) => h.id !== id)].slice(0, 30)
        }
        set(patch)
      },
    }),
    {
      name: 'rasika-player',
      version: 1,
      partialize: (s) => ({
        queue: s.queue,
        index: s.index,
        context: s.context,
        position: s.position,
        duration: s.duration,
        shuffle: s.shuffle,
        repeat: s.repeat,
        history: s.history,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<PlayerState>
        const queue = valid(Array.isArray(p.queue) ? p.queue : [])
        const curId = Array.isArray(p.queue) ? p.queue[p.index ?? 0] : undefined
        const index = Math.max(0, curId ? queue.indexOf(curId) : 0)
        return {
          ...current,
          ...p,
          queue,
          index,
          position: curId && queue[index] === curId ? (p.position ?? 0) : 0,
          history: (Array.isArray(p.history) ? p.history : []).filter((h) => h && trackById.has(h.id)),
          isPlaying: false,
          isBuffering: false,
          expanded: false,
          error: null,
        }
      },
    },
  ),
)

export const useCurrentTrack = (): Track | undefined => usePlayer((s) => trackById.get(s.queue[s.index] ?? ''))

// ───────────────────────── preferences / library ─────────────────────────

interface PrefsState {
  theme: 'dark' | 'light'
  likes: string[]
  likedArtists: string[]
  likedRagas: string[]
  journeyDone: Record<string, boolean>
  saIndex: number
  /** Background play (screen-off keepalive). Off by default everywhere. */
  bgPlay: boolean
  /** the iOS step-by-step coach-mark was collapsed */
  bgGuideDismissed: boolean
  setBgPlay: (v: boolean) => void
  setBgGuideDismissed: (v: boolean) => void
  toggleTheme: () => void
  toggleLike: (id: string) => void
  toggleArtist: (id: string) => void
  toggleRaga: (id: string) => void
  setJourneyDone: (key: string, done: boolean) => void
  setSaIndex: (i: number) => void
}

const toggleIn = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [id, ...list])

export const usePrefs = create<PrefsState>()(
  persist(
    (set, get) => ({
      theme: 'dark',
      likes: [],
      likedArtists: [],
      likedRagas: [],
      journeyDone: {},
      saIndex: 2,
      bgPlay: false,
      bgGuideDismissed: false,
      setBgPlay: (v) => {
        set({ bgPlay: v, ...(v ? { bgGuideDismissed: false } : {}) })
        // runs inside the toggle's click, so starting the keepalive here counts as a user gesture
        bg.setEnabled(v, v && usePlayer.getState().isPlaying)
      },
      setBgGuideDismissed: (v) => set({ bgGuideDismissed: v }),
      toggleTheme: () => set({ theme: get().theme === 'dark' ? 'light' : 'dark' }),
      toggleLike: (id) => set({ likes: toggleIn(get().likes, id) }),
      toggleArtist: (id) => set({ likedArtists: toggleIn(get().likedArtists, id) }),
      toggleRaga: (id) => set({ likedRagas: toggleIn(get().likedRagas, id) }),
      setJourneyDone: (key, done) => set({ journeyDone: { ...get().journeyDone, [key]: done } }),
      setSaIndex: (i) => set({ saIndex: i }),
    }),
    { name: 'rasika-prefs', version: 1 },
  ),
)
