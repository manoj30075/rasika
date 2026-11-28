import { MoreHorizontal, Play, Pause } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatDuration, ragaName, thumb, findRaga, artistById, artistName } from '../data'
import { usePlayer } from '../store/player'
import { useUI } from '../store/ui'
import type { Track } from '../types'
import { Equalizer } from './Motifs'
import { Img, TrackLike } from './ui'

const TYPE_LABEL: Record<string, string> = {
  rtp: 'RTP',
  concert: 'Full concert',
  varnam: 'Varnam',
  tillana: 'Tillana',
  thillana: 'Tillana',
  tani: 'Tani avartanam',
  viruttam: 'Viruttam',
  padam: 'Padam',
  javali: 'Javali',
  bhajan: 'Bhajan',
  abhang: 'Abhang',
  alapana: 'Alapana',
}

export function TrackRow({ track, index, onPlay, hideArtist, hideRaga }: { track: Track; index?: number; onPlay: () => void; hideArtist?: boolean; hideRaga?: boolean }) {
  const isCurrent = usePlayer((s) => s.queue[s.index] === track.id)
  const isPlaying = usePlayer((s) => s.isPlaying)
  const toggle = usePlayer((s) => s.toggle)
  const openMenu = useUI((s) => s.openMenu)
  const raga = hideRaga ? null : track.raga_id
  const ragaObj = raga ? findRaga(raga) : undefined
  const typeTag = track.type ? TYPE_LABEL[track.type.toLowerCase()] : undefined

  return (
    <li
      className={`group relative flex items-center gap-3 rounded-2xl px-2 py-2 transition-colors hover:bg-[color-mix(in_oklab,var(--text)_6%,transparent)] ${
        isCurrent ? 'bg-[color-mix(in_oklab,var(--gold)_10%,transparent)]' : ''
      }`}
    >
      <button
        type="button"
        onClick={() => (isCurrent ? toggle() : onPlay())}
        aria-label={isCurrent && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
        className="relative h-12 w-[4.25rem] shrink-0 overflow-hidden rounded-xl sm:h-14 sm:w-[5.5rem]"
      >
        <Img src={thumb(track.id)} className="h-full w-full" />
        <span
          className={`absolute inset-0 grid place-items-center bg-black/45 text-white transition-opacity ${
            isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
          }`}
        >
          {isCurrent && isPlaying ? (
            <>
              <Equalizer className="group-hover:hidden" />
              <Pause size={18} fill="currentColor" className="hidden group-hover:block" aria-hidden />
            </>
          ) : (
            <Play size={18} fill="currentColor" aria-hidden />
          )}
        </span>
      </button>
      <button type="button" onClick={() => (isCurrent ? toggle() : onPlay())} tabIndex={-1} aria-hidden="true" className="absolute inset-y-0 left-0 right-24 sm:hidden" />
      <div className="min-w-0 flex-1">
        <p className={`truncate text-[0.95rem] font-medium leading-snug ${isCurrent ? 'text-gold-soft' : ''}`}>
          {index != null && <span className="mr-2 hidden text-xs tabular-nums text-faint sm:inline">{String(index + 1).padStart(2, '0')}</span>}
          {track.title}
        </p>
        <p className="mt-0.5 truncate text-[0.8rem] text-muted sm:relative">
          {!hideArtist &&
            (track.artist_ids.length ? (
              track.artist_ids.map((id, i) => (
                <span key={id}>
                  {i > 0 && ', '}
                  {artistById.has(id) ? (
                    <Link to={`/artists/${id}`} className="hover:text-gold hover:underline">
                      {artistName(id)}
                    </Link>
                  ) : (
                    artistName(id)
                  )}
                </span>
              ))
            ) : (
              <span>{track.channel ?? 'Various'}</span>
            ))}
          {raga && (
            <>
              {!hideArtist && <span className="mx-1.5 text-faint">·</span>}
              {ragaObj ? (
                <Link to={`/ragas/${ragaObj.id}`} className="text-gold/90 hover:underline">
                  {ragaObj.name}
                </Link>
              ) : (
                <span className="text-gold/90">{ragaName(raga)}</span>
              )}
            </>
          )}
          {track.tala && <span className="hidden sm:inline"><span className="mx-1.5 text-faint">·</span>{track.tala}</span>}
          {typeTag && (
            <span className="ml-2 inline-block rounded-full border border-line-strong px-1.5 py-px align-middle text-[0.62rem] font-semibold uppercase tracking-wider text-faint">{typeTag}</span>
          )}
        </p>
      </div>
      <span className="hidden text-xs tabular-nums text-faint sm:block">{formatDuration(track.duration)}</span>
      <TrackLike id={track.id} title={track.title} className="relative hidden sm:inline-grid" />
      <button type="button" className="icon-btn relative" aria-label={`More actions for ${track.title}`} aria-haspopup="menu" onClick={(e) => openMenu(track.id, e.currentTarget)}>
        <MoreHorizontal size={19} aria-hidden />
      </button>
    </li>
  )
}

export function TrackList({ tracks, context, hideArtist, hideRaga, numbered, limit }: { tracks: Track[]; context: string; hideArtist?: boolean; hideRaga?: boolean; numbered?: boolean; limit?: number }) {
  const playQueue = usePlayer((s) => s.playQueue)
  const ids = tracks.map((t) => t.id)
  const shown = limit ? tracks.slice(0, limit) : tracks
  return (
    <ul className="-mx-2 space-y-0.5">
      {shown.map((t, i) => (
        <TrackRow key={t.id} track={t} index={numbered ? i : undefined} hideArtist={hideArtist} hideRaga={hideRaga} onPlay={() => playQueue(ids, i, context)} />
      ))}
    </ul>
  )
}
