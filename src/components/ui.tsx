import { useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { ChevronRight, Heart, Play, Shuffle, ListPlus } from 'lucide-react'
import { usePlayer, usePrefs } from '../store/player'
import { useUI } from '../store/ui'
import type { Track } from '../types'
import { YouTubeGlyph, YouTubeHandoffLink } from './Background'

export function Page({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <motion.main
      id="main"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className={`mx-auto w-full max-w-6xl px-4 pb-10 pt-4 sm:px-6 lg:px-10 lg:pt-8 ${className}`}
    >
      {children}
    </motion.main>
  )
}

export function PageHeader({ eyebrow, title, lead, children }: { eyebrow?: string; title: string; lead?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-6 lg:mb-8">
      {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
      <h1 className="text-[2rem] font-medium leading-[1.08] sm:text-5xl">{title}</h1>
      {lead && <p className="mt-3 max-w-2xl text-[0.95rem] leading-relaxed text-muted sm:text-base">{lead}</p>}
      {children}
    </header>
  )
}

export function SectionTitle({ title, to, action, sub }: { title: string; to?: string; action?: ReactNode; sub?: string }) {
  return (
    <div className="mb-3 mt-10 flex items-end justify-between gap-3 first:mt-0">
      <div className="min-w-0">
        <h2 className="text-2xl font-medium sm:text-[1.7rem]">{title}</h2>
        {sub && <p className="mt-0.5 text-sm text-muted">{sub}</p>}
      </div>
      {to ? (
        <Link to={to} className="flex shrink-0 items-center gap-0.5 rounded-full px-2 py-2 text-sm font-medium text-gold hover:text-gold-soft">
          See all <ChevronRight size={16} aria-hidden />
        </Link>
      ) : (
        action
      )}
    </div>
  )
}

export function EmptyState({ icon, title, children }: { icon?: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-12 text-center">
      {icon && <div className="mb-3 text-gold">{icon}</div>}
      <p className="font-display text-xl">{title}</p>
      {children && <div className="mt-2 max-w-sm text-sm leading-relaxed text-muted">{children}</div>}
    </div>
  )
}

/** Image with shimmer skeleton and graceful failure. */
export function Img({ src, alt = '', className = '' }: { src: string; alt?: string; className?: string }) {
  const [state, setState] = useState<'loading' | 'ok' | 'err'>('loading')
  return (
    <span className={`relative block overflow-hidden bg-surface-2 ${className}`}>
      {state === 'loading' && <span className="skeleton absolute inset-0 !rounded-none" />}
      {state !== 'err' && (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onLoad={() => setState('ok')}
          onError={() => setState('err')}
          className={`h-full w-full object-cover transition-opacity duration-500 ${state === 'ok' ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
    </span>
  )
}

export function LikeButton({ active, onToggle, label, size = 18, className = '' }: { active: boolean; onToggle: () => void; label: string; size?: number; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={active ? `Remove ${label} from favourites` : `Add ${label} to favourites`}
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        onToggle()
      }}
      className={`icon-btn ${active ? '!text-kumkum' : ''} ${className}`}
    >
      <motion.span key={String(active)} initial={{ scale: 0.7 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 15 }} className="grid">
        <Heart size={size} fill={active ? 'currentColor' : 'none'} aria-hidden />
      </motion.span>
    </button>
  )
}

export function TrackLike({ id, title, size, className }: { id: string; title: string; size?: number; className?: string }) {
  const liked = usePrefs((s) => s.likes.includes(id))
  const toggle = usePrefs((s) => s.toggleLike)
  return <LikeButton active={liked} onToggle={() => toggle(id)} label={title} size={size} className={className} />
}

/** `bare`: render the buttons straight into the parent flex row (so siblings like a like-button share the wrap). */
export function PlayAll({ tracks, context, className = '', bare = false }: { tracks: Track[]; context: string; className?: string; bare?: boolean }) {
  const playQueue = usePlayer((s) => s.playQueue)
  const addToQueue = usePlayer((s) => s.addToQueue)
  const notify = useUI((s) => s.notify)
  if (!tracks.length) return null
  const ids = tracks.map((t) => t.id)
  return (
    <div className={bare ? 'contents' : `flex flex-wrap items-center gap-2 ${className}`}>
      <button type="button" className="btn btn-gold" onClick={() => playQueue(ids, 0, context)}>
        <Play size={17} fill="currentColor" aria-hidden /> Play all
      </button>
      <button
        type="button"
        className="btn btn-ghost"
        aria-label="Shuffle play"
        onClick={() => {
          const start = Math.floor(Math.random() * ids.length)
          const rest = ids.filter((_, i) => i !== start).sort(() => Math.random() - 0.5)
          playQueue([ids[start], ...rest], 0, context)
        }}
      >
        <Shuffle size={16} aria-hidden /> Shuffle
      </button>
      <button
        type="button"
        className="btn btn-ghost"
        aria-label="Add all to queue"
        onClick={() => {
          ids.forEach((id) => addToQueue(id))
          notify(`Added ${ids.length} recordings to queue`)
        }}
      >
        <ListPlus size={17} aria-hidden /> <span className="hidden sm:inline">Queue all</span>
      </button>
      <YouTubeHandoffLink ids={ids} className="btn btn-ghost">
        <YouTubeGlyph /> <span className="sm:hidden">YouTube</span>
        <span className="hidden sm:inline">Play in YouTube</span>
      </YouTubeHandoffLink>
    </div>
  )
}

export function Stat({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div>
      <div className="font-display text-2xl text-gold-soft sm:text-3xl">{value}</div>
      <div className="mt-0.5 text-[0.6rem] uppercase tracking-[0.1em] text-[#a9a2bd] sm:text-[0.7rem] sm:tracking-[0.14em]">{label}</div>
    </div>
  )
}

export function Sources({ urls }: { urls: string[] }) {
  if (!urls.length) return null
  return (
    <details className="mt-10 text-sm text-muted">
      <summary className="cursor-pointer select-none rounded-md py-2 text-faint hover:text-muted">Sources ({urls.length})</summary>
      <ul className="mt-2 space-y-1.5">
        {urls.map((u) => (
          <li key={u} className="truncate">
            <a href={u} target="_blank" rel="noopener noreferrer" className="underline decoration-line-strong underline-offset-4 hover:text-gold">
              {u.replace(/^https?:\/\/(www\.)?/, '')}
            </a>
          </li>
        ))}
      </ul>
    </details>
  )
}
