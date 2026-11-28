import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Award, ExternalLink, GraduationCap, MapPin, Search, Sparkles, Users } from 'lucide-react'
import { artistById, artists, artistsSorted, findComposer, findRaga, findTrackForPiece, isFavoriteArtist, tracksByArtist, typeLabel } from '../data'
import { usePlayer, usePrefs } from '../store/player'
import { ArtistCard, Monogram } from '../components/Cards'
import { KolamTexture } from '../components/Motifs'
import { TrackList } from '../components/TrackList'
import { EmptyState, LikeButton, Page, PageHeader, PlayAll, SectionTitle, Sources } from '../components/ui'
import { Play } from 'lucide-react'
import NotFound from './NotFound'

const PERCUSSION = ['mridangam', 'ghatam', 'kanjira', 'thavil', 'morsing']

export function ArtistsPage() {
  const [era, setEra] = useState<'all' | 'legend' | 'contemporary'>('all')
  const [kind, setKind] = useState<'all' | 'vocal' | 'instrument' | 'percussion'>('all')
  const [q, setQ] = useState('')
  const list = useMemo(
    () =>
      artistsSorted.filter((a) => {
        if (era !== 'all' && a.era !== era) return false
        const isVocal = a.type.includes('vocal')
        const isPerc = PERCUSSION.some((p) => a.type.includes(p))
        if (kind === 'vocal' && !isVocal) return false
        if (kind === 'percussion' && !isPerc) return false
        if (kind === 'instrument' && (isVocal || isPerc)) return false
        if (q && !`${a.name} ${a.type} ${a.bani ?? ''}`.toLowerCase().includes(q.toLowerCase())) return false
        return true
      }),
    [era, kind, q],
  )
  return (
    <Page>
      <PageHeader eyebrow="The voices" title="Artists" lead="Legends who shaped the modern concert and the musicians carrying it forward today — each with a place to start and recordings to play." />
      <div className="sticky top-[3.4rem] z-20 -mx-4 mb-5 space-y-2 bg-[color-mix(in_oklab,var(--bg)_88%,transparent)] px-4 py-2.5 backdrop-blur-lg sm:-mx-6 sm:px-6 lg:top-0 lg:-mx-10 lg:px-10">
        <label className="relative block">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter artists…" aria-label="Filter artists" className="h-11 w-full rounded-full border border-line bg-surface/70 pl-10 pr-4 text-sm outline-none placeholder:text-faint focus:border-gold" />
        </label>
        <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4" role="group" aria-label="Filters">
          {(['all', 'legend', 'contemporary'] as const).map((e) => (
            <button key={e} type="button" className="chip" aria-pressed={era === e} onClick={() => setEra(e)}>
              {e === 'all' ? 'All eras' : e === 'legend' ? 'Legends' : 'Contemporary'}
            </button>
          ))}
          <span className="mx-1 w-px shrink-0 self-stretch bg-line-strong" aria-hidden />
          {(['all', 'vocal', 'instrument', 'percussion'] as const).map((k) => (
            <button key={k} type="button" className="chip" aria-pressed={kind === k} onClick={() => setKind(k)}>
              {k === 'all' ? 'Everything' : k === 'vocal' ? 'Vocal' : k === 'instrument' ? 'Melodic instruments' : 'Percussion'}
            </button>
          ))}
        </div>
      </div>
      {list.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {list.map((a) => (
            <ArtistCard key={a.id} artist={a} />
          ))}
        </div>
      ) : (
        <EmptyState icon={<Users size={28} />} title={artists.length ? 'No artists match' : 'Artist profiles are on their way'}>
          {artists.length ? 'Try clearing a filter or two.' : 'The research library has not been loaded yet.'}
        </EmptyState>
      )}
    </Page>
  )
}

export function ArtistDetailPage() {
  const { id = '' } = useParams()
  const artist = artistById.get(id)
  const liked = usePrefs((s) => s.likedArtists.includes(id))
  const toggle = usePrefs((s) => s.toggleArtist)
  const playTrack = usePlayer((s) => s.playTrack)
  if (!artist) return <NotFound what="artist" />
  const list = tracksByArtist(artist.id)
  const q = encodeURIComponent(artist.name)
  const related = artistsSorted.filter((a) => a.id !== artist.id && a.type === artist.type && a.era === artist.era).slice(0, 8)

  return (
    <Page>
      <section className="relative -mx-4 -mt-4 overflow-hidden px-4 pb-6 pt-6 sm:-mx-6 sm:px-6 lg:-mx-10 lg:-mt-8 lg:rounded-b-[2rem] lg:px-10 lg:pt-10">
        <div className="absolute inset-0 opacity-50" style={{ background: `radial-gradient(60rem 24rem at 20% 0%, color-mix(in oklab, var(--saffron) 30%, transparent), transparent 70%)` }} />
        <KolamTexture className="text-gold" opacity={0.06} />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:gap-8">
          <Monogram id={artist.id} name={artist.name} className="h-36 w-36 shrink-0 rounded-[2rem] shadow-lift sm:h-52 sm:w-52" textClass="text-5xl sm:text-7xl" />
          <div className="min-w-0 flex-1">
            <p className="eyebrow flex flex-wrap items-center gap-x-2">
              {isFavoriteArtist(artist) && <span className="text-kumkum">♥ Your favourite ·</span>}
              {artist.era === 'legend' ? 'Legend' : 'Contemporary'} · {typeLabel(artist.type)}
            </p>
            <h1 className="mt-2 text-4xl font-medium leading-[1.05] sm:text-6xl">{artist.name}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
              {artist.years && <span>{artist.years}</span>}
              {artist.born_place && (
                <span className="inline-flex items-center gap-1">
                  <MapPin size={14} aria-hidden /> {artist.born_place}
                </span>
              )}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <PlayAll tracks={list} context={artist.name} bare />
              <LikeButton active={liked} onToggle={() => toggle(artist.id)} label={artist.name} className="border border-line-strong" />
            </div>
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-12">
        <div className="min-w-0">
          {artist.start_here && (
            <section className="relative mb-8 overflow-hidden rounded-3xl border border-gold/40 bg-[color-mix(in_oklab,var(--gold)_9%,var(--surface))] p-5">
              <p className="eyebrow flex items-center gap-1.5">
                <Sparkles size={13} aria-hidden /> Start here
              </p>
              <p className="mt-2 text-[0.97rem] leading-relaxed">{artist.start_here}</p>
            </section>
          )}

          <h2 className="mb-3 text-2xl font-medium">Recordings</h2>
          {list.length ? (
            <TrackList tracks={list} context={artist.name} hideArtist={list.every((t) => t.artist_ids.length === 1)} numbered />
          ) : (
            <EmptyState title="No recordings curated yet">Use the Spotify or Apple Music links to hear {artist.name} in the meantime.</EmptyState>
          )}

          {artist.bio && (
            <section className="mt-10">
              <h2 className="mb-3 text-2xl font-medium">Life &amp; music</h2>
              <div className="prose-r text-[0.98rem]">
                {artist.bio.split(/\n{2,}/).map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </section>
          )}
          {artist.style && (
            <section className="mt-8">
              <h2 className="mb-3 text-2xl font-medium">What to listen for</h2>
              <p className="border-l-2 border-gold pl-4 font-display text-lg italic leading-relaxed text-[color-mix(in_oklab,var(--text)_88%,var(--muted))]">{artist.style}</p>
            </section>
          )}
        </div>

        <aside className="min-w-0 space-y-6">
          {(artist.gurus.length > 0 || artist.bani) && (
            <section className="card p-5">
              <h2 className="flex items-center gap-2 text-lg font-medium">
                <GraduationCap size={18} className="text-gold" aria-hidden /> Lineage
              </h2>
              {artist.bani && <p className="mt-2 text-sm leading-relaxed text-muted">{artist.bani}</p>}
              {artist.gurus.length > 0 && (
                <ol className="relative mt-4 space-y-3 border-l border-line-strong pl-5">
                  {artist.gurus.map((g) => (
                    <li key={g} className="relative text-sm">
                      <span className="absolute -left-[1.45rem] top-1.5 h-2 w-2 rounded-full bg-gold ring-4 ring-surface" aria-hidden />
                      {g}
                    </li>
                  ))}
                  <li className="relative text-sm font-semibold text-gold-soft">
                    <span className="absolute -left-[1.55rem] top-1 h-3 w-3 rounded-full bg-kumkum ring-4 ring-surface" aria-hidden />
                    {artist.name}
                  </li>
                </ol>
              )}
            </section>
          )}

          {artist.signature_pieces.length > 0 && (
            <section className="card p-5">
              <h2 className="text-lg font-medium">Signature pieces</h2>
              <ul className="mt-3 divide-y divide-line">
                {artist.signature_pieces.map((p) => {
                  const raga = findRaga(p.raga)
                  const comp = findComposer(p.composer)
                  const t = findTrackForPiece(p.title, { artistId: artist.id, ragaId: raga?.id })
                  const own = t && t.artist_ids.includes(artist.id)
                  return (
                    <li key={p.title} className="flex items-center gap-3 py-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium leading-snug">{p.title}</p>
                        <p className="mt-0.5 truncate text-xs text-muted">
                          {raga ? (
                            <Link to={`/ragas/${raga.id}`} className="text-gold hover:underline">
                              {raga.name}
                            </Link>
                          ) : (
                            p.raga
                          )}
                          {p.raga && p.composer && ' · '}
                          {comp ? (
                            <Link to={`/composers/${comp.id}`} className="hover:text-gold hover:underline">
                              {comp.name}
                            </Link>
                          ) : (
                            p.composer
                          )}
                        </p>
                      </div>
                      {own && (
                        <button type="button" className="icon-btn border border-line-strong !text-gold" aria-label={`Play ${p.title}`} onClick={() => playTrack(t.id, artist.name)}>
                          <Play size={15} fill="currentColor" aria-hidden />
                        </button>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          {artist.awards.length > 0 && (
            <section className="card p-5">
              <h2 className="flex items-center gap-2 text-lg font-medium">
                <Award size={18} className="text-gold" aria-hidden /> Honours
              </h2>
              <ul className="mt-3 space-y-2 text-sm text-muted">
                {artist.awards.map((a) => (
                  <li key={a} className="flex gap-2.5">
                    <span className="mt-[0.55rem] h-1 w-1 shrink-0 rounded-full bg-gold" aria-hidden />
                    <span>{a}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="card p-5">
            <h2 className="text-lg font-medium">Listen elsewhere</h2>
            <div className="mt-3 flex flex-col gap-2">
              <a className="btn btn-ghost justify-between" href={`https://open.spotify.com/search/${q}`} target="_blank" rel="noopener noreferrer">
                Search on Spotify <ExternalLink size={15} aria-hidden />
              </a>
              <a className="btn btn-ghost justify-between" href={`https://music.apple.com/us/search?term=${q}`} target="_blank" rel="noopener noreferrer">
                Search on Apple Music <ExternalLink size={15} aria-hidden />
              </a>
              <a className="btn btn-ghost justify-between" href={`https://www.youtube.com/results?search_query=${q}+carnatic`} target="_blank" rel="noopener noreferrer">
                Search on YouTube <ExternalLink size={15} aria-hidden />
              </a>
              {artist.official_site && (
                <a className="btn btn-ghost justify-between" href={artist.official_site} target="_blank" rel="noopener noreferrer">
                  Official website <ExternalLink size={15} aria-hidden />
                </a>
              )}
            </div>
            <p className="mt-2.5 text-xs text-faint">Spotify, Apple Music and YouTube links open a search for the artist's name, not a verified profile.</p>
          </section>
        </aside>
      </div>

      {related.length > 0 && (
        <>
          <SectionTitle title="In the same company" />
          <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
            {related.map((a) => (
              <ArtistCard key={a.id} artist={a} wide />
            ))}
          </div>
        </>
      )}
      <Sources urls={artist.sources} />
    </Page>
  )
}
