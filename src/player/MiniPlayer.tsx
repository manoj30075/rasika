import { ChevronUp, Loader2, MonitorPlay, Pause, Play, SkipBack, SkipForward } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { ragaName, thumb, trackArtists } from '../data'
import { useCurrentTrack, usePlayer, usePrefs } from '../store/player'
import { TrackLike } from '../components/ui'

export function MiniPlayer() {
  const track = useCurrentTrack()
  const isPlaying = usePlayer((s) => s.isPlaying)
  const isBuffering = usePlayer((s) => s.isBuffering)
  const position = usePlayer((s) => s.position)
  const duration = usePlayer((s) => s.duration)
  const toggle = usePlayer((s) => s.toggle)
  const next = usePlayer((s) => s.next)
  const prev = usePlayer((s) => s.prev)
  const setExpanded = usePlayer((s) => s.setExpanded)
  const bgPlay = usePrefs((s) => s.bgPlay)
  const pct = duration > 0 ? Math.min(100, (position / duration) * 100) : 0

  return (
    <AnimatePresence>
      {track && (
        <motion.section
          aria-label="Player"
          initial={{ y: 90, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 90, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 380, damping: 34 }}
          className="fixed inset-x-2 bottom-[calc(env(safe-area-inset-bottom)+4.25rem)] z-40 lg:inset-x-auto lg:bottom-4 lg:left-[17.5rem] lg:right-6"
        >
          <div className="glass relative mx-auto flex max-w-5xl items-center gap-2 overflow-hidden rounded-2xl p-2 pr-1 shadow-lift sm:gap-3 sm:pr-2">
            <button type="button" onClick={() => setExpanded(true)} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl text-left" aria-label={`Open now playing: ${track.title}`}>
              <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl sm:h-12 sm:w-[4.6rem]">
                <img src={thumb(track.id)} alt="" className="h-full w-full object-cover" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold leading-tight">{track.title}</span>
                <span className="mt-0.5 block truncate text-xs text-muted">
                  {trackArtists(track)}
                  {track.raga_id && <span className="text-gold"> · {ragaName(track.raga_id)}</span>}
                </span>
              </span>
              <ChevronUp size={18} className="hidden shrink-0 text-faint sm:block" aria-hidden />
            </button>
            {bgPlay && (
              // Background play: one tap to the large video, whose fullscreen button starts the iOS trick
              <button type="button" className="icon-btn" onClick={() => setExpanded(true)} aria-label="Show video / Fullscreen" title="Show video (for fullscreen / Picture-in-Picture)">
                <MonitorPlay size={19} aria-hidden />
              </button>
            )}
            <TrackLike id={track.id} title={track.title} className="hidden sm:inline-grid" />
            <button type="button" className="icon-btn hidden sm:inline-grid" onClick={prev} aria-label="Previous">
              <SkipBack size={19} fill="currentColor" aria-hidden />
            </button>
            <button type="button" onClick={toggle} aria-label={isPlaying ? 'Pause' : 'Play'} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-text text-bg transition-transform active:scale-90">
              {isBuffering && isPlaying ? <Loader2 size={19} className="animate-spin" aria-hidden /> : isPlaying ? <Pause size={19} fill="currentColor" aria-hidden /> : <Play size={19} fill="currentColor" className="translate-x-px" aria-hidden />}
            </button>
            <button type="button" className="icon-btn" onClick={() => next()} aria-label="Next">
              <SkipForward size={19} fill="currentColor" aria-hidden />
            </button>
            <span className="absolute inset-x-3 bottom-0 h-[2px] overflow-hidden rounded-full bg-line" aria-hidden="true">
              <span className="block h-full rounded-full bg-gradient-to-r from-gold to-saffron transition-[width] duration-1000 ease-linear" style={{ width: `${pct}%` }} />
            </span>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  )
}
