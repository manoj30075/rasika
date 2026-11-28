import { Link, useParams } from 'react-router-dom'
import { Feather, Languages, MapPin, PenLine, Play } from 'lucide-react'
import { composerById, composers, findRaga, findTrackForPiece, tracksByComposer } from '../data'
import { usePlayer } from '../store/player'
import { ComposerCard, Monogram } from '../components/Cards'
import { KolamTexture } from '../components/Motifs'
import { TrackList } from '../components/TrackList'
import { EmptyState, Page, PageHeader, PlayAll, Sources } from '../components/ui'
import NotFound from './NotFound'

const TRINITY = ['tyagaraja', 'muthuswami-dikshitar', 'syama-sastri']

export function ComposersPage() {
  const trinity = TRINITY.map((id) => composerById.get(id)).filter((c) => !!c)
  const rest = composers.filter((c) => !TRINITY.includes(c.id))
  return (
    <Page>
      <PageHeader eyebrow="The vaggeyakaras" title="Composers" lead="Carnatic music is a composer's tradition as much as a performer's. These saint-poets set word and melody together; their kritis are the canvas on which every concert is painted." />
      {trinity.length > 0 && (
        <>
          <h2 className="mb-3 text-2xl font-medium">The Trinity</h2>
          <div className="mb-8 grid gap-3 md:grid-cols-3">
            {trinity.map((c) => (
              <Link key={c.id} to={`/composers/${c.id}`} className="group relative overflow-hidden rounded-3xl border border-line p-5 transition-colors hover:border-gold">
                <div className="absolute inset-0 bg-gradient-to-br from-[color-mix(in_oklab,var(--gold)_14%,var(--surface))] to-[color-mix(in_oklab,var(--kumkum)_12%,var(--surface))]" />
                <KolamTexture className="text-gold" opacity={0.08} />
                <div className="relative">
                  <Monogram id={c.id} name={c.name} className="h-14 w-14 rounded-2xl" textClass="text-lg" />
                  <h3 className="mt-4 text-2xl font-medium leading-tight">{c.name}</h3>
                  <p className="mt-1 text-sm text-muted">{c.years}</p>
                  {c.mudra && <p className="mt-3 text-xs text-faint">Signature · <span className="text-gold-soft">{c.mudra}</span></p>}
                </div>
              </Link>
            ))}
          </div>
          <h2 className="mb-3 text-2xl font-medium">Before &amp; after</h2>
        </>
      )}
      {composers.length ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(trinity.length ? rest : composers).map((c) => (
            <ComposerCard key={c.id} composer={c} />
          ))}
        </div>
      ) : (
        <EmptyState icon={<Feather size={28} />} title="Composer notes are on their way">The research library has not been loaded yet.</EmptyState>
      )}
    </Page>
  )
}

export function ComposerDetailPage() {
  const { id = '' } = useParams()
  const c = composerById.get(id)
  const playTrack = usePlayer((s) => s.playTrack)
  if (!c) return <NotFound what="composer" />
  const list = tracksByComposer(c.id)
  const facts = [
    { icon: MapPin, label: 'Place', value: c.place },
    { icon: Languages, label: 'Language', value: c.language },
    { icon: PenLine, label: 'Mudra (signature)', value: c.mudra },
  ].filter((f) => f.value)
  return (
    <Page>
      <section className="flex flex-col gap-5 sm:flex-row sm:items-end sm:gap-8">
        <Monogram id={c.id} name={c.name} className="h-32 w-32 shrink-0 rounded-[2rem] shadow-lift sm:h-44 sm:w-44" textClass="text-4xl sm:text-6xl" />
        <div className="min-w-0">
          <p className="eyebrow">Composer{c.years ? ` · ${c.years}` : ''}</p>
          <h1 className="mt-2 text-4xl font-medium leading-[1.05] sm:text-6xl">{c.name}</h1>
          <div className="mt-4">
            <PlayAll tracks={list} context={c.name} />
          </div>
        </div>
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-12">
        <div className="min-w-0">
          {c.bio && (
            <div className="prose-r text-[0.98rem]">
              {c.bio.split(/\n{2,}/).map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          )}
          <h2 className="mb-3 mt-8 text-2xl font-medium">Recordings</h2>
          {list.length ? <TrackList tracks={list} context={c.name} numbered /> : <EmptyState title="No recordings curated yet">Compositions by {c.name} will appear here as the library grows.</EmptyState>}
        </div>
        <aside className="min-w-0 space-y-6">
          {facts.length > 0 && (
            <section className="card divide-y divide-line px-5">
              {facts.map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex gap-3 py-3.5">
                  <Icon size={17} className="mt-0.5 shrink-0 text-gold" aria-hidden />
                  <div className="min-w-0">
                    <p className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-faint">{label}</p>
                    <p className="mt-0.5 text-sm">{value}</p>
                  </div>
                </div>
              ))}
            </section>
          )}
          {c.famous_works.length > 0 && (
            <section className="card p-5">
              <h2 className="text-lg font-medium">Famous works</h2>
              <ul className="mt-3 divide-y divide-line">
                {c.famous_works.map((w) => {
                  const raga = findRaga(w.raga)
                  const t = findTrackForPiece(w.title, { ragaId: raga?.id })
                  const ok = t && (!t.composer_id || t.composer_id === c.id)
                  return (
                    <li key={w.title} className="flex items-center gap-3 py-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium leading-snug">{w.title}</p>
                        {w.raga && (
                          <p className="mt-0.5 truncate text-xs text-muted">
                            {raga ? (
                              <Link to={`/ragas/${raga.id}`} className="text-gold hover:underline">
                                {raga.name}
                              </Link>
                            ) : (
                              w.raga
                            )}
                          </p>
                        )}
                      </div>
                      {ok && (
                        <button type="button" className="icon-btn border border-line-strong !text-gold" aria-label={`Play ${w.title}`} onClick={() => playTrack(t.id, c.name)}>
                          <Play size={15} fill="currentColor" aria-hidden />
                        </button>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
        </aside>
      </div>
      <Sources urls={c.sources} />
    </Page>
  )
}
