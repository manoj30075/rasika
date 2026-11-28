import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Clock, Music2, Search, Heart as HeartIcon, Play, CircleDot } from 'lucide-react'
import { findComposer, findTrackForPiece, moreRagas, ragaById, ragas, tracksByRaga } from '../data'
import { ALL_MELAKARTAS } from '../lib/music'
import { usePlayer, usePrefs } from '../store/player'
import { RagaCard } from '../components/Cards'
import { Kolam } from '../components/Motifs'
import { ScalePlayer } from '../components/Scale'
import { TrackList } from '../components/TrackList'
import { EmptyState, LikeButton, Page, PageHeader, PlayAll, SectionTitle, Sources } from '../components/ui'
import type { Raga } from '../types'
import NotFound from './NotFound'

const STOP = new Set(['and', 'the', 'of', 'a', 'with', 'in', 'to', 'for', 'very', 'often', 'also', 'its', 'can', 'or', 'but', 'yet', 'an', 'is', 'that', 'it', 'at', 'on', 'by', 'as', 'raga', 'ragas', 'mood', 'feel', 'feeling', 'quality', 'sense', 'full', 'deep', 'deeply', 'gentle', 'gently'])

function moodTags(): string[] {
  const counts = new Map<string, number>()
  for (const r of ragas) {
    const seen = new Set<string>()
    for (const w of (r.mood ?? '').toLowerCase().split(/[^a-z]+/)) {
      if (w.length < 4 || STOP.has(w) || seen.has(w)) continue
      seen.add(w)
      counts.set(w, (counts.get(w) ?? 0) + 1)
    }
  }
  return [...counts.entries()]
    .filter(([, n]) => n >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 9)
    .map(([w]) => w)
}

export function parentMelakartaNumber(r: Raga): number | null {
  if (r.type === 'melakarta' && typeof r.melakarta_number === 'number') return r.melakarta_number
  const p = r.parent_melakarta
  if (!p) return typeof r.melakarta_number === 'number' ? r.melakarta_number : null
  const m = /(\d{1,2})/.exec(p)
  if (m) {
    const n = Number(m[1])
    if (n >= 1 && n <= 72) return n
  }
  const pl = p.toLowerCase().replace(/[^a-z]/g, '')
  const hit = ALL_MELAKARTAS.find((x) => pl.includes(x.name.toLowerCase()) || (x.popular && pl.includes(x.popular.toLowerCase())))
  return hit?.number ?? null
}

export function RagasPage() {
  const [q, setQ] = useState('')
  const [type, setType] = useState<'all' | 'melakarta' | 'janya'>('all')
  const [mood, setMood] = useState<string | null>(null)
  const moods = useMemo(moodTags, [])
  const list = useMemo(
    () =>
      ragas.filter((r) => {
        if (type !== 'all' && r.type !== type) return false
        if (mood && !(r.mood ?? '').toLowerCase().includes(mood)) return false
        if (q) {
          const hay = `${r.name} ${r.mood ?? ''} ${r.famous_kritis.map((k) => k.title).join(' ')}`.toLowerCase()
          if (!hay.includes(q.toLowerCase())) return false
        }
        return true
      }),
    [q, type, mood],
  )
  return (
    <Page>
      <PageHeader eyebrow="The melodic universe" title="Ragas" lead="A raga is more than a scale — it is a personality built from characteristic phrases, ornaments and moods. Hear each one's ascent and descent, then listen to the masters bring it alive." />
      <div className="sticky top-[3.4rem] z-20 -mx-4 mb-5 space-y-2 bg-[color-mix(in_oklab,var(--bg)_88%,transparent)] px-4 py-2.5 backdrop-blur-lg sm:-mx-6 sm:px-6 lg:top-0 lg:-mx-10 lg:px-10">
        <label className="relative block">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search ragas, moods or kritis…" aria-label="Search ragas" className="h-11 w-full rounded-full border border-line bg-surface/70 pl-10 pr-4 text-sm outline-none placeholder:text-faint focus:border-gold" />
        </label>
        <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4" role="group" aria-label="Filters">
          {(['all', 'melakarta', 'janya'] as const).map((t) => (
            <button key={t} type="button" className="chip" aria-pressed={type === t} onClick={() => setType(t)}>
              {t === 'all' ? 'All ragas' : t === 'melakarta' ? 'Melakarta (parent)' : 'Janya (derived)'}
            </button>
          ))}
          {moods.length > 0 && <span className="mx-1 w-px shrink-0 self-stretch bg-line-strong" aria-hidden />}
          {moods.map((m) => (
            <button key={m} type="button" className="chip capitalize" aria-pressed={mood === m} onClick={() => setMood(mood === m ? null : m)}>
              {m}
            </button>
          ))}
        </div>
      </div>
      <Link to="/melakarta" className="card mb-4 flex items-center gap-4 p-4 transition-colors hover:border-line-strong">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[color-mix(in_oklab,var(--gold)_16%,transparent)] text-gold">
          <CircleDot size={22} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-lg leading-tight">The melakarta wheel</span>
          <span className="block text-sm text-muted">See how all 72 parent ragas are generated from simple rules.</span>
        </span>
      </Link>
      {list.length ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((r) => (
            <RagaCard key={r.id} raga={r} />
          ))}
        </div>
      ) : (
        <EmptyState icon={<Music2 size={28} />} title={ragas.length ? 'No ragas match' : 'Raga notes are on their way'}>
          {ragas.length ? 'Try a different search or clear the filters.' : 'The research library has not been loaded yet.'}
        </EmptyState>
      )}
      {moreRagas.length > 0 && !q && !mood && type === 'all' && (
        <section className="mt-10">
          <h2 className="text-2xl font-medium">More ragas in the library</h2>
          <p className="mb-3 mt-1 text-sm text-muted">No notes yet for these — but there are recordings to hear.</p>
          <div className="flex flex-wrap gap-2">
            {moreRagas.map((r) => (
              <Link key={r.id} to={`/ragas/${r.id}`} className="chip">
                {r.name} <span className="text-faint">{tracksByRaga(r.id).length}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </Page>
  )
}

export function RagaDetailPage() {
  const { id = '' } = useParams()
  const raga = ragaById.get(id)
  const liked = usePrefs((s) => s.likedRagas.includes(id))
  const toggle = usePrefs((s) => s.toggleRaga)
  const playTrack = usePlayer((s) => s.playTrack)
  if (!raga) return <NotFound what="raga" />
  const list = tracksByRaga(raga.id)
  const parentNo = parentMelakartaNumber(raga)
  const parent = parentNo ? ALL_MELAKARTAS[parentNo - 1] : null
  const parentRaga = parent && raga.type !== 'melakarta' ? ragas.find((r) => r.type === 'melakarta' && r.melakarta_number === parent.number) : undefined
  const siblings = ragas.filter((r) => r.id !== raga.id && parentNo && parentMelakartaNumber(r) === parentNo).slice(0, 8)

  return (
    <Page>
      <section className="relative overflow-hidden rounded-[2rem] border border-line bg-[color-mix(in_oklab,var(--surface)_80%,transparent)] p-5 sm:p-9">
        <Kolam className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 text-gold/10" strokeWidth={0.8} />
        <div className="relative">
          <p className="eyebrow">
            {raga.type === 'melakarta' ? `Melakarta raga · No. ${raga.melakarta_number ?? '—'}` : raga.type === 'other' ? 'Raga' : 'Janya raga'}
            {parent && raga.type !== 'melakarta' && (
              <>
                {' · from '}
                <Link to={parentRaga ? `/ragas/${parentRaga.id}` : `/melakarta?m=${parent.number}`} className="underline decoration-gold/50 underline-offset-4">
                  {parent.popular ?? parent.name} ({parent.number})
                </Link>
              </>
            )}
          </p>
          <h1 className="mt-2 text-5xl font-medium leading-none sm:text-7xl">{raga.name}</h1>
          {raga.mood && <p className="mt-3 max-w-2xl font-display text-xl italic text-gold-soft sm:text-2xl">{raga.mood}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted">
            {raga.time && (
              <span className="chip !cursor-default">
                <Clock size={14} aria-hidden /> {raga.time}
              </span>
            )}
            {parent && (
              <Link to={`/melakarta?m=${parent.number}`} className="chip">
                <CircleDot size={14} aria-hidden /> {parent.chakraName} chakra
              </Link>
            )}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <PlayAll tracks={list} context={`Raga · ${raga.name}`} bare />
            <LikeButton active={liked} onToggle={() => toggle(raga.id)} label={`raga ${raga.name}`} className="border border-line-strong" />
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-12">
        <div className="min-w-0">
          {(raga.arohanam || raga.avarohanam) && (
            <>
              <h2 className="mb-3 text-2xl font-medium">The scale</h2>
              <ScalePlayer arohanam={raga.arohanam} avarohanam={raga.avarohanam} />
            </>
          )}

          {raga.description && (
            <section className="mt-8">
              <h2 className="mb-3 text-2xl font-medium">Character</h2>
              <div className="prose-r text-[0.98rem]">
                {raga.description.split(/\n{2,}/).map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </section>
          )}

          <h2 className={`mb-3 text-2xl font-medium ${raga.arohanam || raga.description ? 'mt-8' : ''}`}>Recordings in {raga.name}</h2>
          {list.length ? (
            <TrackList tracks={list} context={`Raga · ${raga.name}`} hideRaga numbered />
          ) : (
            <EmptyState icon={<HeartIcon size={24} />} title="No recordings curated yet">
              Try searching YouTube for “{raga.name} raga” while we add some.
            </EmptyState>
          )}
        </div>

        <aside className="min-w-0 space-y-6">
          {raga.famous_kritis.length > 0 && (
            <section className="card p-5">
              <h2 className="text-lg font-medium">Famous compositions</h2>
              <ul className="mt-3 divide-y divide-line">
                {raga.famous_kritis.map((k) => {
                  const comp = findComposer(k.composer)
                  const t = findTrackForPiece(k.title, { ragaId: raga.id })
                  const ok = t && (!t.raga_id || t.raga_id === raga.id)
                  return (
                    <li key={k.title} className="flex items-center gap-3 py-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium leading-snug">{k.title}</p>
                        <p className="mt-0.5 truncate text-xs text-muted">
                          {comp ? (
                            <Link to={`/composers/${comp.id}`} className="hover:text-gold hover:underline">
                              {comp.name}
                            </Link>
                          ) : (
                            k.composer
                          )}
                          {k.tala && ` · ${k.tala}`}
                        </p>
                      </div>
                      {ok && (
                        <button type="button" className="icon-btn border border-line-strong !text-gold" aria-label={`Play ${k.title}`} onClick={() => playTrack(t.id, `Raga · ${raga.name}`)}>
                          <Play size={15} fill="currentColor" aria-hidden />
                        </button>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
          {siblings.length > 0 && (
            <section className="card p-5">
              <h2 className="text-lg font-medium">Same family</h2>
              <p className="mt-1 text-xs text-muted">Ragas sharing the parent scale {parent?.popular ?? parent?.name}.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {siblings.map((r) => (
                  <Link key={r.id} to={`/ragas/${r.id}`} className="chip">
                    {r.name}
                  </Link>
                ))}
              </div>
            </section>
          )}
        </aside>
      </div>
      {siblings.length === 0 && ragas.length > 1 && (
        <>
          <SectionTitle title="Keep exploring" to="/ragas" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ragas.filter((r) => r.id !== raga.id).slice(0, 3).map((r) => (
              <RagaCard key={r.id} raga={r} />
            ))}
          </div>
        </>
      )}
      <Sources urls={raga.sources} />
    </Page>
  )
}
