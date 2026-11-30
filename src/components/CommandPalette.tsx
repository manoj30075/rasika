import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useNavigate } from 'react-router-dom'
import { BookOpen, CircleDot, Feather, Music2, Play, Search, Smartphone, User, X } from 'lucide-react'
import { artistsSorted, composers, concepts, fold, ragas, thumb, trackArtists, tracks, typeLabel } from '../data'
import { ALL_MELAKARTAS } from '../lib/music'
import { usePlayer } from '../store/player'
import { useUI } from '../store/ui'

interface Result {
  key: string
  group: string
  title: string
  sub?: string
  icon: typeof Search
  image?: string
  run: () => void
}

const score = (hay: string, hayFold: string, q: string, qFold: string) => {
  const h = hay.toLowerCase()
  if (h.startsWith(q)) return 4
  if (h.includes(' ' + q)) return 3
  if (h.includes(q)) return 2
  if (qFold.length >= 3 && hayFold.includes(qFold)) return 1
  return 0
}

export function CommandPalette() {
  const open = useUI((s) => s.paletteOpen)
  const setOpen = useUI((s) => s.setPalette)
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const nav = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen(!useUI.getState().paletteOpen)
      } else if (e.key === '/' && !/input|textarea|select/i.test((e.target as HTMLElement)?.tagName ?? '')) {
        e.preventDefault()
        setOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setOpen])

  useEffect(() => {
    if (open) {
      setQ('')
      setActive(0)
      const t = window.setTimeout(() => inputRef.current?.focus(), 30)
      return () => window.clearTimeout(t)
    }
  }, [open])

  const index = useMemo(
    () => ({
      artists: artistsSorted.map((a) => ({ a, f: fold(a.name) })),
      ragas: ragas.map((r) => ({ r, f: fold(r.name) })),
      composers: composers.map((c) => ({ c, f: fold(c.name) })),
      concepts: concepts.map((c) => ({ c, f: fold(c.term) })),
      tracks: tracks.map((t) => ({ t, hay: `${t.title} ${trackArtists(t)} ${t.raga_id ?? ''}`, f: fold(`${t.title}${trackArtists(t)}${t.raga_id ?? ''}`) })),
      mela: ALL_MELAKARTAS.map((m) => ({ m, f: fold(m.name) })),
    }),
    [],
  )

  const results = useMemo<Result[]>(() => {
    const query = q.trim().toLowerCase()
    const close = () => setOpen(false)
    const go = (to: string) => () => {
      usePlayer.getState().setExpanded(false)
      nav(to)
      close()
    }
    if (!query) {
      return [
        ...artistsSorted.slice(0, 3).map((a) => ({ key: 'a' + a.id, group: 'Suggested', title: a.name, sub: typeLabel(a.type), icon: User, run: go(`/artists/${a.id}`) })),
        { key: 'j', group: 'Suggested', title: 'Listening Journey', sub: 'A guided path back into Carnatic music', icon: BookOpen, run: go('/journey') },
        { key: 'm', group: 'Suggested', title: 'Melakarta wheel', sub: 'All 72 parent ragas', icon: CircleDot, run: go('/melakarta') },
        { key: 't', group: 'Suggested', title: 'Tala counter', sub: 'Keep time with Adi, Rupakam, Chapu', icon: BookOpen, run: go('/learn?tab=talas') },
      ]
    }
    const qf = fold(query)
    const pick = <T,>(items: T[], hay: (x: T) => string, f: (x: T) => string, n: number) =>
      items
        .map((x) => ({ x, s: score(hay(x), f(x), query, qf) }))
        .filter((r) => r.s > 0)
        .sort((a, b) => b.s - a.s)
        .slice(0, n)
        .map((r) => r.x)
    const out: Result[] = []
    for (const { a } of pick(index.artists, (x) => x.a.name, (x) => x.f, 5))
      out.push({ key: 'a' + a.id, group: 'Artists', title: a.name, sub: [typeLabel(a.type), a.years].filter(Boolean).join(' · '), icon: User, run: go(`/artists/${a.id}`) })
    for (const { r } of pick(index.ragas, (x) => x.r.name, (x) => x.f, 5))
      out.push({ key: 'r' + r.id, group: 'Ragas', title: r.name, sub: r.mood ?? r.type, icon: Music2, run: go(`/ragas/${r.id}`) })
    for (const { c } of pick(index.composers, (x) => x.c.name, (x) => x.f, 4))
      out.push({ key: 'c' + c.id, group: 'Composers', title: c.name, sub: c.years ?? undefined, icon: Feather, run: go(`/composers/${c.id}`) })
    for (const { t } of pick(index.tracks, (x) => x.hay, (x) => x.f, 8))
      out.push({
        key: 't' + t.id,
        group: 'Recordings',
        title: t.title,
        sub: trackArtists(t),
        icon: Play,
        image: thumb(t.id),
        run: () => {
          usePlayer.getState().playTrack(t.id, 'Search')
          close()
        },
      })
    for (const { c } of pick(index.concepts, (x) => x.c.term, (x) => x.f, 4))
      out.push({ key: 'k' + c.id, group: 'Glossary', title: c.term, sub: c.short ?? undefined, icon: BookOpen, run: go(`/learn?tab=glossary&term=${encodeURIComponent(c.id)}`) })
    for (const { m } of pick(index.mela, (x) => `${x.m.name} ${x.m.number}`, (x) => x.f, 3))
      out.push({ key: 'm' + m.number, group: 'Melakarta', title: `${m.number}. ${m.name}`, sub: `${m.chakraName} chakra · ${m.swaras.join(' ')}`, icon: CircleDot, run: go(`/melakarta?m=${m.number}`) })
    if (score('khamas app beta iphone ipad apple tv', 'khamas app beta iphone ipad apple tv', query, qf) > 0)
      out.unshift({ key: 'khamas-app', group: 'Khamas', title: 'Khamas app', sub: 'Carnatic music on iPhone, iPad and Apple TV', icon: Smartphone, run: go('/khamas?from=nav') })
    return out
  }, [q, index, nav, setOpen])

  useEffect(() => setActive(0), [q])
  useEffect(() => {
    listRef.current?.querySelector(`[data-idx="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => Math.min(results.length - 1, a + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(0, a - 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      results[active]?.run()
    } else if (e.key === 'Escape') setOpen(false)
  }

  let lastGroup = ''
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-label="Search">
          <motion.div className="absolute inset-0 bg-black/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="relative mx-auto mt-[max(env(safe-area-inset-top),0.75rem)] flex max-h-[min(34rem,calc(100dvh-1.5rem))] w-[calc(100%-1.5rem)] max-w-xl flex-col overflow-hidden rounded-2xl border border-line-strong bg-surface shadow-lift sm:mt-[12vh]"
          >
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search size={18} className="shrink-0 text-gold" aria-hidden />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Search artists, ragas, kritis, composers…"
                aria-label="Search everything"
                role="combobox"
                aria-expanded="true"
                aria-controls="palette-results"
                aria-activedescendant={results[active] ? `pr-${active}` : undefined}
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                className="h-14 flex-1 bg-transparent text-base outline-none placeholder:text-faint"
              />
              <button type="button" className="icon-btn !h-9 !w-9" onClick={() => setOpen(false)} aria-label="Close search">
                <X size={18} aria-hidden />
              </button>
            </div>
            <div ref={listRef} id="palette-results" role="listbox" className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
              {results.length === 0 && <p className="px-3 py-10 text-center text-sm text-muted">Nothing found for “{q}”. Try a raga, an artist or the first words of a kriti.</p>}
              {results.map((r, i) => {
                const header = r.group !== lastGroup ? r.group : null
                lastGroup = r.group
                const Icon = r.icon
                return (
                  <div key={r.key}>
                    {header && <p className="eyebrow px-3 pb-1 pt-3 !text-faint">{header}</p>}
                    <button
                      id={`pr-${i}`}
                      data-idx={i}
                      role="option"
                      aria-selected={i === active}
                      type="button"
                      onMouseMove={() => setActive(i)}
                      onClick={r.run}
                      className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-1.5 text-left ${i === active ? 'bg-[color-mix(in_oklab,var(--gold)_14%,transparent)]' : ''}`}
                    >
                      {r.image ? (
                        <img src={r.image} alt="" loading="lazy" className="h-9 w-12 shrink-0 rounded-md object-cover" />
                      ) : (
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-surface-2 text-gold">
                          <Icon size={16} aria-hidden />
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{r.title}</span>
                        {r.sub && <span className="block truncate text-xs text-muted">{r.sub}</span>}
                      </span>
                    </button>
                  </div>
                )
              })}
            </div>
            <div className="hidden items-center gap-4 border-t border-line px-4 py-2 text-[0.7rem] text-faint sm:flex">
              <span>↑↓ navigate</span>
              <span>↵ open</span>
              <span>esc close</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
