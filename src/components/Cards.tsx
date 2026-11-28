import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { Play } from 'lucide-react'
import { isFavoriteArtist, thumb, tracksByArtist, tracksByRaga, typeLabel, tracksByComposer } from '../data'
import type { Artist, Composer, Raga } from '../types'
import { usePlayer } from '../store/player'
import { Img } from './ui'
import { Kolam } from './Motifs'
import { SwaraRow } from './Scale'

const initials = (name: string) =>
  name
    .replace(/[^A-Za-z. ]/g, ' ')
    .split(/[\s.]+/)
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 3)
    .join('')
    .toUpperCase()

const hash = (s: string) => {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return h
}
const GRADS = [
  ['#3a2466', '#b0452f'],
  ['#1f2a63', '#a8741a'],
  ['#5a1d3c', '#d2793d'],
  ['#16404a', '#b89038'],
  ['#3d1f5c', '#c2364b'],
  ['#22315e', '#5f8f7e'],
]
export const gradFor = (id: string) => {
  const [a, b] = GRADS[hash(id) % GRADS.length]
  return `linear-gradient(140deg, ${a}, ${b})`
}

/** Square-ish artwork: monogram on a temple-toned gradient with a kolam watermark. */
export function Monogram({ id, name, className = '', textClass = 'text-4xl' }: { id: string; name: string; className?: string; textClass?: string }) {
  return (
    <span className={`relative grid place-items-center overflow-hidden text-white ${className}`} style={{ background: gradFor(id) }} aria-hidden="true">
      <Kolam className="absolute -right-[18%] -top-[18%] h-[85%] w-[85%] text-white/20" />
      <span className={`relative font-display font-medium tracking-tight drop-shadow ${textClass}`}>{initials(name)}</span>
    </span>
  )
}

export function ArtistCard({ artist, wide }: { artist: Artist; wide?: boolean }) {
  const list = tracksByArtist(artist.id)
  const playQueue = usePlayer((s) => s.playQueue)
  const fav = isFavoriteArtist(artist)
  return (
    <motion.div whileHover={{ y: -4 }} transition={{ type: 'spring', stiffness: 400, damping: 26 }} className={`group relative ${wide ? 'w-44 shrink-0 snap-start sm:w-52' : ''}`}>
      <Link to={`/artists/${artist.id}`} className="block rounded-3xl">
        <div className="relative aspect-[4/5] overflow-hidden rounded-3xl border border-line">
          <Monogram id={artist.id} name={artist.name} className="absolute inset-0 h-full w-full" textClass="text-5xl -translate-y-5" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
          {fav && <span className="absolute left-3 top-3 rounded-full bg-black/45 px-2 py-1 text-[0.6rem] font-semibold uppercase tracking-widest text-[#f1d59a] backdrop-blur">Your favourite</span>}
          <div className="absolute inset-x-0 bottom-0 p-3.5 pr-14">
            <p className="line-clamp-2 font-display text-[1.02rem] font-medium leading-tight text-white sm:text-[1.12rem]">{artist.name}</p>
            <p className="mt-1 truncate text-xs text-white/70">
              {typeLabel(artist.type)}
              {list.length > 0 && ` · ${list.length} tracks`}
            </p>
          </div>
        </div>
      </Link>
      {list.length > 0 && (
        <button
          type="button"
          aria-label={`Play ${artist.name}`}
          onClick={() => playQueue(list.map((t) => t.id), 0, artist.name)}
          className="absolute bottom-3 right-3 grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-gold to-saffron text-on-gold shadow-lg transition-transform hover:scale-110 active:scale-90"
        >
          <Play size={16} fill="currentColor" className="translate-x-px" aria-hidden />
        </button>
      )}
    </motion.div>
  )
}

export function RagaCard({ raga }: { raga: Raga }) {
  const n = tracksByRaga(raga.id).length
  return (
    <motion.div whileHover={{ y: -3 }} transition={{ type: 'spring', stiffness: 400, damping: 26 }}>
      <Link to={`/ragas/${raga.id}`} className="card relative block h-full overflow-hidden p-4 transition-colors hover:border-line-strong sm:p-5">
        <Kolam className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 text-gold/10" />
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-xl font-medium leading-tight sm:text-[1.4rem]">{raga.name}</h3>
          <span className="shrink-0 rounded-full border border-line-strong px-2 py-0.5 text-[0.62rem] font-semibold uppercase tracking-wider text-faint">
            {raga.type === 'melakarta' ? `Mela ${raga.melakarta_number ?? ''}` : 'Janya'}
          </span>
        </div>
        {raga.mood && <p className="mt-1.5 line-clamp-2 text-sm text-muted">{raga.mood}</p>}
        <div className="mt-3">
          <SwaraRow scale={raga.arohanam} />
        </div>
        <p className="mt-3 text-xs text-faint">{n > 0 ? `${n} recording${n === 1 ? '' : 's'}` : `${raga.famous_kritis.length} famous kritis`}</p>
      </Link>
    </motion.div>
  )
}

export function ComposerCard({ composer }: { composer: Composer }) {
  const n = tracksByComposer(composer.id).length
  return (
    <motion.div whileHover={{ y: -3 }} transition={{ type: 'spring', stiffness: 400, damping: 26 }}>
      <Link to={`/composers/${composer.id}`} className="card flex h-full items-center gap-4 p-3.5 transition-colors hover:border-line-strong">
        <Monogram id={composer.id} name={composer.name} className="h-16 w-16 shrink-0 rounded-2xl" textClass="text-xl" />
        <div className="min-w-0">
          <h3 className="truncate text-lg font-medium leading-tight">{composer.name}</h3>
          <p className="mt-0.5 truncate text-xs text-muted">{[composer.years, composer.language].filter(Boolean).join(' · ')}</p>
          <p className="mt-1 text-xs text-faint">{n > 0 ? `${n} recordings` : `${composer.famous_works.length} works`}</p>
        </div>
      </Link>
    </motion.div>
  )
}

export function TrackTile({ id, title, sub, onPlay, progress }: { id: string; title: string; sub: string; onPlay: () => void; progress?: number }) {
  return (
    <button type="button" onClick={onPlay} className="group w-56 shrink-0 snap-start text-left sm:w-64" aria-label={`Play ${title}`}>
      <span className="relative block aspect-video overflow-hidden rounded-2xl border border-line">
        <Img src={thumb(id, 'mq')} className="h-full w-full transition-transform duration-500 group-hover:scale-105" />
        <span className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <span className="absolute bottom-2.5 right-2.5 grid h-9 w-9 place-items-center rounded-full bg-white/95 text-black shadow-lg transition-transform group-hover:scale-110">
          <Play size={15} fill="currentColor" className="translate-x-px" aria-hidden />
        </span>
        {progress != null && progress > 0 && (
          <span className="absolute inset-x-0 bottom-0 h-1 bg-white/25">
            <span className="block h-full bg-gradient-to-r from-gold to-saffron" style={{ width: `${Math.min(100, progress * 100)}%` }} />
          </span>
        )}
      </span>
      <span className="mt-2 block truncate text-sm font-medium">{title}</span>
      <span className="block truncate text-xs text-muted">{sub}</span>
    </button>
  )
}
