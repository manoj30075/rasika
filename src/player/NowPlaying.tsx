import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, Reorder, useDragControls } from 'motion/react'
import { Link } from 'react-router-dom'
import { ChevronDown, GripVertical, ListMusic, Loader2, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward, Trash2, X } from 'lucide-react'
import { artistById, artistName, findComposer, findRaga, formatDuration, thumb, trackArtists, trackById } from '../data'
import { useCurrentTrack, usePlayer } from '../store/player'
import { Equalizer } from '../components/Motifs'
import { TrackLike } from '../components/ui'
import { IOSGuide, NowPlayingBackgroundBar, YouTubeGlyph, YouTubeHandoffLink } from '../components/Background'

function SeekBar() {
  const position = usePlayer((s) => s.position)
  const duration = usePlayer((s) => s.duration)
  const seek = usePlayer((s) => s.seek)
  const [drag, setDrag] = useState<number | null>(null)
  const value = drag ?? position
  const max = Math.max(duration, 1)
  const pct = Math.min(100, (value / max) * 100)
  return (
    <div>
      <input
        type="range"
        min={0}
        max={max}
        step={1}
        value={Math.min(value, max)}
        aria-label="Seek"
        aria-valuetext={`${formatDuration(value) || '0:00'} of ${formatDuration(duration) || '0:00'}`}
        onChange={(e) => setDrag(Number(e.target.value))}
        onPointerUp={() => drag != null && (seek(drag), setDrag(null))}
        onKeyUp={() => drag != null && (seek(drag), setDrag(null))}
        onBlur={() => drag != null && (seek(drag), setDrag(null))}
        className="seek h-6 w-full cursor-pointer appearance-none bg-transparent"
        style={{ ['--pct' as string]: `${pct}%` }}
      />
      <div className="-mt-0.5 flex justify-between text-[0.7rem] tabular-nums text-faint">
        <span>{formatDuration(value) || '0:00'}</span>
        <span>{formatDuration(duration) || '–:––'}</span>
      </div>
    </div>
  )
}

function QueueItem({ id, i, current }: { id: string; i: number; current: boolean }) {
  const t = trackById.get(id)
  const controls = useDragControls()
  const jumpTo = usePlayer((s) => s.jumpTo)
  const removeAt = usePlayer((s) => s.removeAt)
  const isPlaying = usePlayer((s) => s.isPlaying)
  if (!t) return null
  return (
    <Reorder.Item
      value={id}
      dragListener={false}
      dragControls={controls}
      className={`flex items-center gap-2 rounded-xl py-1.5 pl-1 pr-0 ${current ? 'bg-[color-mix(in_oklab,var(--gold)_12%,transparent)]' : 'bg-transparent'}`}
      whileDrag={{ scale: 1.02, backgroundColor: 'var(--surface-2)', boxShadow: '0 12px 30px -12px rgba(0,0,0,.6)' }}
    >
      <button
        type="button"
        aria-label={`Drag to reorder ${t.title}`}
        className="grid h-10 w-7 shrink-0 cursor-grab touch-none place-items-center text-faint active:cursor-grabbing"
        onPointerDown={(e) => controls.start(e)}
      >
        <GripVertical size={16} aria-hidden />
      </button>
      <button type="button" onClick={() => jumpTo(i)} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label={`Play ${t.title}`} aria-current={current ? 'true' : undefined}>
        <span className="relative h-10 w-14 shrink-0 overflow-hidden rounded-lg">
          <img src={thumb(t.id)} alt="" loading="lazy" className="h-full w-full object-cover" />
          {current && (
            <span className="absolute inset-0 grid place-items-center bg-black/50">
              <Equalizer playing={isPlaying} />
            </span>
          )}
        </span>
        <span className="min-w-0">
          <span className={`block truncate text-sm font-medium ${current ? 'text-gold-soft' : ''}`}>{t.title}</span>
          <span className="block truncate text-xs text-muted">{trackArtists(t)}</span>
        </span>
      </button>
      <span className="hidden text-xs tabular-nums text-faint sm:block">{formatDuration(t.duration)}</span>
      <button type="button" className="icon-btn !h-10 !w-10" aria-label={`Remove ${t.title} from queue`} onClick={() => removeAt(i)}>
        <X size={16} aria-hidden />
      </button>
    </Reorder.Item>
  )
}

function Queue() {
  const queue = usePlayer((s) => s.queue)
  const index = usePlayer((s) => s.index)
  const setQueueOrder = usePlayer((s) => s.setQueueOrder)
  const clearQueue = usePlayer((s) => s.clearQueue)
  const context = usePlayer((s) => s.context)
  const total = queue.reduce((n, id) => n + (trackById.get(id)?.duration ?? 0), 0)
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between gap-2 pb-2">
        <div className="min-w-0">
          <h3 className="font-display text-xl">Queue</h3>
          <p className="truncate text-xs text-muted">
            {queue.length} {queue.length === 1 ? 'recording' : 'recordings'}
            {total > 0 && ` · ${formatDuration(total)}`}
            {context && ` · ${context}`}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <YouTubeHandoffLink ids={queue} index={index} className="chip !text-text">
            <YouTubeGlyph size={16} /> <span>Play in YouTube</span>
          </YouTubeHandoffLink>
          {queue.length > 1 && (
            <button type="button" className="chip" onClick={clearQueue} aria-label="Clear upcoming">
              <Trash2 size={14} aria-hidden /> <span className="hidden sm:inline">Clear upcoming</span>
            </button>
          )}
        </div>
      </div>
      <Reorder.Group axis="y" values={queue} onReorder={setQueueOrder} className="-mx-1 min-h-0 flex-1 space-y-0.5 overflow-y-auto overscroll-contain px-1 pb-6" layoutScroll>
        {queue.map((id, i) => (
          <QueueItem key={id} id={id} i={i} current={i === index} />
        ))}
      </Reorder.Group>
    </div>
  )
}

export function NowPlaying() {
  const expanded = usePlayer((s) => s.expanded)
  const setExpanded = usePlayer((s) => s.setExpanded)
  const track = useCurrentTrack()
  const isPlaying = usePlayer((s) => s.isPlaying)
  const isBuffering = usePlayer((s) => s.isBuffering)
  const shuffle = usePlayer((s) => s.shuffle)
  const repeat = usePlayer((s) => s.repeat)
  const error = usePlayer((s) => s.error)
  const { toggle, next, prev, toggleShuffle, cycleRepeat } = usePlayer.getState()
  const [showQueue, setShowQueue] = useState(false)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!expanded) return
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setExpanded(false)
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [expanded, setExpanded])

  useEffect(() => {
    if (!track && expanded) setExpanded(false)
  }, [track, expanded, setExpanded])

  const raga = track?.raga_id ? findRaga(track.raga_id) : undefined
  const composer = track?.composer_id ? findComposer(track.composer_id) : undefined
  const close = () => setExpanded(false)

  return (
    <AnimatePresence>
      {expanded && track && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Now playing"
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', stiffness: 300, damping: 34 }}
          className="fixed inset-0 z-[60] flex flex-col bg-bg"
        >
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            <img src={thumb(track.id, 'hq')} alt="" className="h-full w-full scale-125 object-cover opacity-30 blur-3xl saturate-150" />
            <div className="absolute inset-0 bg-gradient-to-b from-bg/50 via-bg/85 to-bg" />
          </div>

          <div className="relative flex items-center justify-between px-3 pb-1 pt-[calc(env(safe-area-inset-top)+0.5rem)] lg:px-8 lg:pt-5">
            <button ref={closeRef} type="button" className="icon-btn" onClick={close} aria-label="Close now playing">
              <ChevronDown size={24} aria-hidden />
            </button>
            <div className="min-w-0 text-center">
              <p className="eyebrow">Now playing</p>
            </div>
            <button type="button" className={`icon-btn lg:invisible ${showQueue ? '!text-gold' : ''}`} onClick={() => setShowQueue((v) => !v)} aria-label="Toggle queue" aria-pressed={showQueue}>
              <ListMusic size={21} aria-hidden />
            </button>
          </div>

          <div className="relative mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-4 px-5 pb-[calc(env(safe-area-inset-bottom)+1rem)] lg:flex-row lg:gap-10 lg:px-10 lg:pb-10">
            <div data-np-scroll className="no-scrollbar flex min-h-0 w-full shrink-0 flex-col overflow-x-hidden max-lg:max-h-full max-lg:overflow-y-auto [&>*]:shrink-0 lg:w-[56%] lg:justify-center">
              <div id="np-video-slot" className="aspect-video w-full overflow-hidden rounded-2xl bg-black/60 ring-1 ring-line" />
              {error && <p role="alert" className="mt-2 rounded-xl bg-kumkum/15 px-3 py-2 text-center text-xs text-kumkum">{error}</p>}
              <div className={showQueue ? 'max-lg:hidden' : ''}>
                <IOSGuide onClose={close} />
              </div>

              <div className={`mt-4 flex items-start gap-2 ${showQueue ? 'max-lg:hidden' : ''}`}>
                <div className="min-w-0 flex-1">
                  <h2 className="line-clamp-2 text-[1.45rem] font-medium leading-tight sm:text-3xl">{track.title}</h2>
                  <p className="mt-1 truncate text-sm text-muted">
                    {track.artist_ids.length
                      ? track.artist_ids.map((id, i) => (
                          <span key={id}>
                            {i > 0 && ', '}
                            {artistById.has(id) ? (
                              <Link to={`/artists/${id}`} onClick={close} className="hover:text-gold hover:underline">
                                {artistName(id)}
                              </Link>
                            ) : (
                              artistName(id)
                            )}
                          </span>
                        ))
                      : trackArtists(track)}
                  </p>
                </div>
                <TrackLike id={track.id} title={track.title} size={22} />
              </div>

              <div className={`no-scrollbar -mx-1 mt-2.5 flex gap-1.5 overflow-x-auto px-1 ${showQueue ? 'max-lg:hidden' : ''}`}>
                {raga ? (
                  <Link to={`/ragas/${raga.id}`} onClick={close} className="chip !min-h-8 !py-1 !text-xs">
                    Raga · {raga.name}
                  </Link>
                ) : null}
                {composer ? (
                  <Link to={`/composers/${composer.id}`} onClick={close} className="chip !min-h-8 !py-1 !text-xs">
                    {composer.name}
                  </Link>
                ) : null}
                {track.tala && <span className="chip !min-h-8 !py-1 !text-xs">{track.tala}</span>}
              </div>

              <div className="mt-3">
                <SeekBar />
              </div>

              <div className="mt-1 flex items-center justify-between sm:justify-center sm:gap-6">
                <button type="button" className={`icon-btn ${shuffle ? '!text-gold' : ''}`} onClick={toggleShuffle} aria-label="Shuffle" aria-pressed={shuffle}>
                  <Shuffle size={19} aria-hidden />
                </button>
                <button type="button" className="icon-btn !h-14 !w-14 !text-text" onClick={prev} aria-label="Previous">
                  <SkipBack size={26} fill="currentColor" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={toggle}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="grid h-[4.25rem] w-[4.25rem] place-items-center rounded-full bg-gradient-to-br from-gold to-saffron text-on-gold shadow-[0_12px_36px_-10px_var(--saffron)] transition-transform active:scale-90"
                >
                  {isBuffering && isPlaying ? <Loader2 size={28} className="animate-spin" aria-hidden /> : isPlaying ? <Pause size={28} fill="currentColor" aria-hidden /> : <Play size={28} fill="currentColor" className="translate-x-0.5" aria-hidden />}
                </button>
                <button type="button" className="icon-btn !h-14 !w-14 !text-text" onClick={() => next()} aria-label="Next">
                  <SkipForward size={26} fill="currentColor" aria-hidden />
                </button>
                <button type="button" className={`icon-btn ${repeat !== 'off' ? '!text-gold' : ''}`} onClick={cycleRepeat} aria-label={`Repeat: ${repeat}`}>
                  {repeat === 'one' ? <Repeat1 size={19} aria-hidden /> : <Repeat size={19} aria-hidden />}
                </button>
              </div>

              <div className={showQueue ? 'max-lg:hidden' : ''}>
                <NowPlayingBackgroundBar onClose={close} />
              </div>
            </div>

            <div className="flex min-h-0 flex-1 flex-col border-t border-line pt-3 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <Queue />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
