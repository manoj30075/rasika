import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Check, ChevronDown, CircleHelp, Copy, ExternalLink, Lock, Maximize, Music, PictureInPicture2, Play, Smartphone, X } from 'lucide-react'
import { formatDuration } from '../data'
import { isIOS, isStandalone } from '../lib/platform'
import { musicUrl, watchUrl, watchVideosUrl, WATCH_VIDEOS_MAX } from '../lib/youtubeLinks'
import { usePlayer, usePrefs } from '../store/player'
import { useUI } from '../store/ui'

/** Pause the embedded player when playback is being handed to YouTube (sync, inside the tap). */
function pauseForHandoff() {
  const p = usePlayer.getState()
  if (p.isPlaying) p.pause()
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.setAttribute('readonly', '')
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      ta.remove()
      return ok
    } catch {
      return false
    }
  }
}

/** YouTube's red play glyph (lucide no longer ships brand icons). */
export function YouTubeGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="1.5" y="4.5" width="21" height="15" rx="4.5" fill="#ff0033" />
      <path d="M10 8.8v6.4l5.6-3.2z" fill="#fff" />
    </svg>
  )
}

/**
 * A real <a target="_blank"> (not window.open from async code) so that on iPhone the
 * universal link opens the YouTube app, where Premium background play works.
 */
export function YouTubeHandoffLink({
  ids,
  index = 0,
  className = 'btn btn-ghost',
  children,
}: {
  ids: string[]
  index?: number
  className?: string
  children?: ReactNode
}) {
  if (!ids.length) return null
  const n = Math.min(ids.length, WATCH_VIDEOS_MAX)
  return (
    <a
      href={watchVideosUrl(ids, index)}
      target="_blank"
      rel="noopener"
      className={className}
      data-handoff="youtube"
      onClick={pauseForHandoff}
      title={`Open ${n === 1 ? 'this recording' : `these ${n} recordings`} as a list in YouTube — with Premium it keeps playing with the screen off`}
    >
      {children ?? (
        <>
          <YouTubeGlyph /> Play in YouTube
        </>
      )}
    </a>
  )
}

/** iOS-only flag, computed once (UA does not change at runtime). */
const IOS = isIOS()
const STANDALONE = isStandalone()

export function BgPlaySwitch({ id = 'bg-play-switch', label = 'Background play', sub }: { id?: string; label?: string; sub?: ReactNode }) {
  const on = usePrefs((s) => s.bgPlay)
  const set = usePrefs((s) => s.setBgPlay)
  return (
    <div className="flex items-center justify-between gap-4">
      <label htmlFor={id} className="min-w-0 cursor-pointer">
        <span className="flex items-center gap-2 font-medium">
          {label}
          <span className="rounded-full border border-line-strong px-1.5 py-px text-[0.6rem] font-semibold uppercase tracking-wider text-faint">Experimental</span>
        </span>
        {sub && <span className="mt-0.5 block text-sm text-muted">{sub}</span>}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={on}
        onClick={() => set(!on)}
        className={`relative h-8 w-[3.25rem] shrink-0 rounded-full border transition-colors ${on ? 'border-gold bg-gradient-to-r from-gold to-saffron' : 'border-line-strong bg-surface-2'}`}
      >
        <span className={`absolute top-[3px] h-6 w-6 rounded-full shadow transition-all ${on ? 'left-[1.45rem] bg-white' : 'left-[3px] bg-[var(--muted)]'}`} />
        <span className="sr-only">{label}</span>
      </button>
    </div>
  )
}

const STEPS: { icon: ReactNode; text: string }[] = [
  { icon: <Maximize size={13} />, text: 'Video fullscreen ⤢' },
  { icon: <PictureInPicture2 size={13} />, text: 'PiP or swipe Home' },
  { icon: <Lock size={13} />, text: 'Lock' },
  { icon: <Play size={13} />, text: 'Tap Play on lock screen' },
]

/** Coach-mark shown in Now Playing on iPhone/iPad while Background play is on. */
export function IOSGuide({ onClose }: { onClose?: () => void }) {
  const on = usePrefs((s) => s.bgPlay)
  const dismissed = usePrefs((s) => s.bgGuideDismissed)
  const setDismissed = usePrefs((s) => s.setBgGuideDismissed)
  const queue = usePlayer((s) => s.queue)
  const index = usePlayer((s) => s.index)
  if (!on || !IOS) return null
  if (dismissed)
    return (
      <button type="button" onClick={() => setDismissed(false)} className="mt-2 flex items-center gap-1.5 text-xs font-medium text-gold" data-testid="bg-guide-collapsed">
        <Smartphone size={14} aria-hidden /> Screen-off steps <ChevronDown size={14} aria-hidden />
      </button>
    )
  return (
    <section aria-label="How to keep listening with the screen off" data-testid="bg-guide" className="relative mt-2 rounded-2xl border border-gold/50 bg-[color-mix(in_oklab,var(--gold)_10%,var(--surface))] py-2 pl-3 pr-9">
      <button type="button" className="icon-btn absolute right-0.5 top-0.5 !h-8 !w-8" aria-label="Hide steps" onClick={() => setDismissed(true)}>
        <X size={15} aria-hidden />
      </button>
      <p className="text-[0.72rem] font-semibold uppercase tracking-wider text-gold-soft">Screen off?{STANDALONE ? ' Safari works best' : ''}</p>
      <ol className="mt-1 flex flex-wrap items-center gap-x-1 gap-y-1 text-[0.76rem] leading-tight text-[color-mix(in_oklab,var(--text)_90%,var(--muted))]">
        {STEPS.map((s, i) => (
          <li key={i} className="flex items-center gap-1">
            {i > 0 && <span className="text-faint" aria-hidden>›</span>}
            <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-gold/25 text-[0.6rem] font-bold text-gold-soft">{i + 1}</span>
            <span className="text-gold" aria-hidden>{s.icon}</span>
            <span>{s.text}</span>
          </li>
        ))}
      </ol>
      <p className="mt-1 text-[0.7rem] leading-snug text-muted">
        Some iOS versions only. Reliable with Premium:{' '}
        <YouTubeHandoffLink ids={queue} index={index} className="font-semibold text-gold underline underline-offset-2">
          play in the YouTube app
        </YouTubeHandoffLink>
        .{' '}
        <Link to="/settings" onClick={onClose} className="underline underline-offset-2">
          Help
        </Link>
      </p>
    </section>
  )
}

/** Row under the transport controls in Now Playing: handoff + background toggle + more options. */
export function NowPlayingBackgroundBar({ onClose }: { onClose: () => void }) {
  const queue = usePlayer((s) => s.queue)
  const index = usePlayer((s) => s.index)
  const position = usePlayer((s) => s.position)
  const bgPlay = usePrefs((s) => s.bgPlay)
  const setBgPlay = usePrefs((s) => s.setBgPlay)
  const notify = useUI((s) => s.notify)
  const [more, setMore] = useState(false)
  const id = queue[index]
  if (!id) return null
  const n = Math.min(queue.length, WATCH_VIDEOS_MAX)
  return (
    <div className="mt-3">
      <div className="flex items-center gap-2">
        <YouTubeHandoffLink ids={queue} index={index} className="btn btn-ghost !min-h-10 min-w-0 flex-1 !px-3 !text-[0.82rem]">
          <YouTubeGlyph /> <span className="truncate">Play in YouTube</span> <span className="hidden font-normal text-faint sm:inline">· background</span>
        </YouTubeHandoffLink>
        <button type="button" className="chip !min-h-10 shrink-0 !px-3" aria-pressed={bgPlay} onClick={() => setBgPlay(!bgPlay)} title="Background play (experimental keepalive)">
          {bgPlay ? <Check size={14} aria-hidden /> : <Smartphone size={14} aria-hidden />} Screen-off
        </button>
        <button type="button" className="icon-btn !h-10 !w-10 border border-line-strong" aria-label="More listening options" aria-expanded={more} onClick={() => setMore((v) => !v)}>
          <ChevronDown size={17} className={`transition-transform ${more ? 'rotate-180' : ''}`} aria-hidden />
        </button>
      </div>
      {more && (
        <div className="mt-2 grid grid-cols-1 gap-1.5 rounded-2xl border border-line bg-surface/70 p-1.5 text-sm sm:grid-cols-2">
          <a href={musicUrl(id)} target="_blank" rel="noopener" onClick={pauseForHandoff} className="flex min-h-10 items-center gap-2 rounded-xl px-3 hover:bg-surface-2">
            <Music size={16} className="text-gold" aria-hidden /> Open this track in YouTube Music
          </a>
          <a href={watchUrl(id, position)} target="_blank" rel="noopener" onClick={pauseForHandoff} className="flex min-h-10 items-center gap-2 rounded-xl px-3 hover:bg-surface-2">
            <ExternalLink size={16} className="text-gold" aria-hidden /> Open this track in YouTube{position > 5 ? ` at ${formatDuration(position)}` : ''}
          </a>
          <button
            type="button"
            className="flex min-h-10 items-center gap-2 rounded-xl px-3 text-left hover:bg-surface-2"
            onClick={async () => notify((await copyText(watchVideosUrl(queue, index))) ? `Copied a YouTube link to ${n} recording${n === 1 ? '' : 's'}` : 'Could not copy the link')}
          >
            <Copy size={16} className="text-gold" aria-hidden /> Copy queue link ({n})
          </button>
          <Link to="/settings" onClick={onClose} className="flex min-h-10 items-center gap-2 rounded-xl px-3 hover:bg-surface-2">
            <CircleHelp size={16} className="text-gold" aria-hidden /> Listening with the screen off
          </Link>
        </div>
      )}
    </div>
  )
}

/** The honest, ranked explanation. Rendered on the Settings page. */
export function ScreenOffHelp() {
  const queue = usePlayer((s) => s.queue)
  const index = usePlayer((s) => s.index)
  return (
    <section id="screen-off" aria-labelledby="screen-off-title" className="card p-5 sm:p-6">
      <h2 id="screen-off-title" className="text-2xl font-medium">Listening with the screen off</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Rasika plays recordings through YouTube’s embedded player. On iPhone, Safari pauses web video when you lock the screen or leave the page, and a web page can’t override that. Three ways around it, most reliable first:
      </p>

      <ol className="mt-5 space-y-5">
        <li>
          <h3 className="grid grid-cols-[1.5rem_1fr] items-center gap-x-2 font-semibold">
            <span className="grid h-6 w-6 place-items-center rounded-full bg-leaf/20 text-xs text-leaf">1</span> <span>Play in the YouTube app</span> <span className="col-start-2 font-sans text-xs font-semibold uppercase tracking-wider text-leaf">Reliable with Premium</span>
          </h3>
          <ol className="mt-2 list-decimal space-y-1 pl-10 text-sm leading-relaxed text-[color-mix(in_oklab,var(--text)_85%,var(--muted))]">
            <li>
              Tap <b>Play in YouTube</b> (in Now Playing, the queue, or next to <b>Play all</b>). Rasika pauses here and opens your queue — current track first, up to 50 — as a list.
            </li>
            <li>On iPhone it opens in the YouTube app (if installed). If it opens in a browser instead, long-press the button and choose “Open in YouTube”.</li>
            <li>Lock the phone. With YouTube Premium it keeps playing, with lock-screen controls and next/previous through the list.</li>
            <li>
              Prefer YouTube Music? In Now Playing, open <b>More listening options</b> → <b>Open this track in YouTube Music</b>.
            </li>
          </ol>
          {queue.length > 0 && (
            <div className="mt-3 pl-8">
              <YouTubeHandoffLink ids={queue} index={index} className="btn btn-ghost !min-h-10">
                <YouTubeGlyph /> Play current queue in YouTube
              </YouTubeHandoffLink>
            </div>
          )}
        </li>
        <li>
          <h3 className="grid grid-cols-[1.5rem_1fr] items-center gap-x-2 font-semibold">
            <span className="grid h-6 w-6 place-items-center rounded-full bg-gold/20 text-xs text-gold">2</span> <span>Fullscreen → Picture-in-Picture → lock → Play</span> <span className="col-start-2 font-sans text-xs font-semibold uppercase tracking-wider text-gold">Works on some iOS versions</span>
          </h3>
          <ol className="mt-2 list-decimal space-y-1 pl-10 text-sm leading-relaxed text-[color-mix(in_oklab,var(--text)_85%,var(--muted))]">
            <li>Start a recording and open Now Playing (tap the mini-player, or its video button).</li>
            <li>Tap the <b>fullscreen</b> button at the bottom-right of the video — iOS’s own video player opens.</li>
            <li>Tap the <b>Picture-in-Picture</b> button (top-left) or swipe up to Home — the video shrinks to a floating window.</li>
            <li>Lock the phone. If the music stops, tap <b>Play</b> on the lock-screen player.</li>
          </ol>
          <p className="mt-2 pl-8 text-xs leading-relaxed text-muted">Reported working on iOS 26.1 and broken on some later builds; Apple changes this often. Playback stops at the end of the track — it won’t move through the queue.</p>
        </li>
        <li>
          <h3 className="grid grid-cols-[1.5rem_1fr] items-center gap-x-2 font-semibold">
            <span className="grid h-6 w-6 place-items-center rounded-full bg-kumkum/20 text-xs text-kumkum">3</span> <span>Background play keepalive</span> <span className="col-start-2 font-sans text-xs font-semibold uppercase tracking-wider text-kumkum">Experimental</span>
          </h3>
          <p className="mt-2 pl-8 text-sm leading-relaxed text-[color-mix(in_oklab,var(--text)_85%,var(--muted))]">
            When on, Rasika plays an inaudible sound while music plays so the page keeps an audio session, puts the real track on the lock screen with play / pause / next / previous / seek, tries to restart YouTube if iOS pauses it, and resumes when you come back. iOS often still pauses the video — if so, tap Play on the lock screen, or use option 1. It stops whenever you pause, and is off unless you turn it on.
          </p>
          <div className="mt-3 pl-8">
            <BgPlaySwitch id="bg-play-switch-help" />
          </div>
        </li>
      </ol>
    </section>
  )
}
