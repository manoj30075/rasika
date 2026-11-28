import { useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useNavigate } from 'react-router-dom'
import { ExternalLink, Heart, ListEnd, ListStart, Music2, Play, User, Feather } from 'lucide-react'
import { artistById, artistName, findComposer, findRaga, thumb, trackArtists, trackById } from '../data'
import { usePlayer, usePrefs } from '../store/player'
import { useUI } from '../store/ui'

export function TrackMenu() {
  const menu = useUI((s) => s.menu)
  const close = useUI((s) => s.closeMenu)
  const notify = useUI((s) => s.notify)
  const nav = useNavigate()
  const track = menu ? trackById.get(menu.trackId) : undefined
  const liked = usePrefs((s) => (track ? s.likes.includes(track.id) : false))

  useEffect(() => {
    if (!menu) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menu, close])

  const desktop = typeof window !== 'undefined' && window.innerWidth >= 640
  const p = usePlayer.getState
  const go = (to: string) => {
    usePlayer.getState().setExpanded(false)
    nav(to)
  }
  const raga = track?.raga_id ? findRaga(track.raga_id) : undefined
  const composer = track?.composer_id ? findComposer(track.composer_id) : undefined

  const items = track
    ? [
        { icon: Play, label: 'Play now', fn: () => p().playTrack(track.id) },
        { icon: ListStart, label: 'Play next', fn: () => (p().playNext(track.id), notify('Playing next')) },
        { icon: ListEnd, label: 'Add to queue', fn: () => (p().addToQueue(track.id), notify('Added to queue')) },
        { icon: Heart, label: liked ? 'Remove from favourites' : 'Add to favourites', fn: () => usePrefs.getState().toggleLike(track.id) },
        ...track.artist_ids.filter((id) => artistById.has(id)).slice(0, 2).map((id) => ({ icon: User, label: `Go to ${artistName(id)}`, fn: () => go(`/artists/${id}`) })),
        ...(raga ? [{ icon: Music2, label: `Raga ${raga.name}`, fn: () => go(`/ragas/${raga.id}`) }] : []),
        ...(composer ? [{ icon: Feather, label: composer.name, fn: () => go(`/composers/${composer.id}`) }] : []),
        { icon: ExternalLink, label: 'Open on YouTube', fn: () => window.open(`https://www.youtube.com/watch?v=${track.id}`, '_blank', 'noopener') },
      ]
    : []

  const style = menu && desktop ? { left: Math.max(12, Math.min(menu.x - 264, window.innerWidth - 276)), top: Math.min(menu.y + 4, window.innerHeight - (items.length * 44 + 90)) } : undefined

  return (
    <AnimatePresence>
      {menu && track && (
        <>
          <motion.div key="scrim" className="fixed inset-0 z-[90] bg-black/50 sm:bg-transparent" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close} />
          <motion.div
            key="menu"
            role="menu"
            aria-label={`Actions for ${track.title}`}
            initial={desktop ? { opacity: 0, scale: 0.96, y: -4 } : { y: '100%' }}
            animate={desktop ? { opacity: 1, scale: 1, y: 0 } : { y: 0 }}
            exit={desktop ? { opacity: 0, scale: 0.96 } : { y: '100%' }}
            transition={{ type: 'spring', stiffness: 420, damping: 36 }}
            style={style}
            className="glass fixed z-[91] max-sm:inset-x-0 max-sm:bottom-0 max-sm:rounded-t-3xl max-sm:pb-[calc(env(safe-area-inset-bottom)+0.75rem)] sm:w-[264px] sm:rounded-2xl !bg-surface shadow-lift"
          >
            <div className="flex items-center gap-3 border-b border-line p-3">
              <img src={thumb(track.id)} alt="" className="h-10 w-14 rounded-lg object-cover" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{track.title}</p>
                <p className="truncate text-xs text-muted">{trackArtists(track)}</p>
              </div>
            </div>
            <div className="p-1.5">
              {items.map(({ icon: Icon, label, fn }) => (
                <button
                  key={label}
                  role="menuitem"
                  type="button"
                  className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm hover:bg-[color-mix(in_oklab,var(--text)_8%,transparent)]"
                  onClick={() => {
                    fn()
                    close()
                  }}
                >
                  <Icon size={17} className="shrink-0 text-gold" aria-hidden />
                  <span className="truncate">{label}</span>
                </button>
              ))}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

export function Toast() {
  const toast = useUI((s) => s.toast)
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+9.5rem)] z-[95] flex justify-center lg:bottom-28">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8 }}
            className="rounded-full bg-text px-4 py-2 text-sm font-medium text-bg shadow-lift"
          >
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
