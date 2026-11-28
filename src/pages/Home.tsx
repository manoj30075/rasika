import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowRight, Compass, Play, Sparkles } from 'lucide-react'
import { artists, artistsSorted, composers, isFavoriteArtist, journey, ragaOfTheDay, ragas, trackArtists, trackById, tracks, tracksByArtist, tracksByRaga } from '../data'
import { usePlayer, usePrefs } from '../store/player'
import { ArtistCard, RagaCard, TrackTile } from '../components/Cards'
import { Kolam, KolamTexture } from '../components/Motifs'
import { ScalePlayer } from '../components/Scale'
import { TrackList } from '../components/TrackList'
import { Page, SectionTitle, Stat } from '../components/ui'

function greeting() {
  const h = new Date().getHours()
  if (h < 5) return 'Late-night listening'
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export default function Home() {
  const history = usePlayer((s) => s.history)
  const resume = usePlayer((s) => s.resume)
  const playQueue = usePlayer((s) => s.playQueue)
  const journeyDone = usePrefs((s) => s.journeyDone)
  const rotd = ragaOfTheDay()
  const rotdTracks = rotd ? tracksByRaga(rotd.id) : []
  const favs = artistsSorted.filter(isFavoriteArtist)
  const featured = [...favs, ...artistsSorted.filter((a) => !isFavoriteArtist(a) && tracksByArtist(a.id).length > 0)].slice(0, 12)
  const favTracks = favs.flatMap((a) => tracksByArtist(a.id).slice(0, 6))
  const doneCount = journey.filter((j) => journeyDone[`w${j.week}`]).length
  const nextStep = journey.find((j) => !journeyDone[`w${j.week}`]) ?? journey[0]
  const cont = history.map((h) => ({ h, t: trackById.get(h.id) })).filter((x) => x.t)
  const concerts = tracks.filter((t) => t.type === 'concert').slice(0, 10)

  return (
    <Page>
      {/* Hero */}
      <section className="relative overflow-hidden rounded-[2rem] border border-line bg-gradient-to-br from-[#241a52] via-[#191338] to-[#3a1630] px-5 pb-6 pt-7 text-[#f3ecdf] sm:px-10 sm:pb-10 sm:pt-14">
        <KolamTexture className="text-[#e3b563]" opacity={0.13} />
        <motion.div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 text-[#e3b563]/30 sm:-right-16 sm:-top-28 sm:h-[26rem] sm:w-[26rem]" animate={{ rotate: 360 }} transition={{ duration: 140, repeat: Infinity, ease: 'linear' }}>
          <Kolam className="h-full w-full" strokeWidth={0.7} />
        </motion.div>
        <div className="relative max-w-2xl">
          <p className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-[#e3b563]">{greeting()}, Manu</p>
          <h1 className="mt-2.5 text-[2.3rem] font-medium leading-[1.03] sm:text-6xl">
            Come back to the <em className="bg-gradient-to-r from-[#f1d59a] via-[#e3b563] to-[#f2913d] bg-clip-text pr-1 text-transparent">music you grew up with.</em>
          </h1>
          <p className="mt-3 max-w-xl text-[0.92rem] leading-relaxed text-[#cfc6dd] sm:mt-4 sm:text-lg">
            Rasika is a listening room for Carnatic music — the voices, the ragas and the stories behind them, from M.S. Subbulakshmi to Sanjay Subrahmanyan and T.M. Krishna.
          </p>
          <div className="mt-5 flex flex-wrap gap-2 sm:mt-6 sm:gap-2.5">
            {favTracks.length > 0 && (
              <button type="button" className="btn btn-gold" onClick={() => playQueue(favTracks.map((t) => t.id).sort(() => Math.random() - 0.5), 0, 'Your favourites')}>
                <Play size={17} fill="currentColor" aria-hidden /> Play favourites
              </button>
            )}
            <Link to="/journey" className="btn border border-white/25 bg-white/5 text-[#f3ecdf] hover:border-[#e3b563]">
              <Compass size={17} aria-hidden /> {doneCount > 0 ? 'Continue journey' : 'Start the journey'}
            </Link>
          </div>
          <div className="mt-6 grid max-w-md grid-cols-4 gap-2 sm:mt-8 sm:gap-6">
            <Stat value={tracks.length} label="Recordings" />
            <Stat value={artists.length} label="Artists" />
            <Stat value={ragas.length} label="Ragas" />
            <Stat value={composers.length} label="Composers" />
          </div>
        </div>
      </section>

      {cont.length > 0 && (
        <>
          <SectionTitle title="Continue listening" />
          <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
            {cont.slice(0, 10).map(({ h, t }) => (
              <TrackTile key={h.id} id={h.id} title={t!.title} sub={trackArtists(t!)} progress={h.duration ? h.position / h.duration : 0} onPlay={() => resume(h.id)} />
            ))}
          </div>
        </>
      )}

      {featured.length > 0 && (
        <>
          <SectionTitle title="Featured artists" sub="Your three favourites first" to="/artists" />
          <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
            {featured.map((a) => (
              <ArtistCard key={a.id} artist={a} wide />
            ))}
          </div>
        </>
      )}

      {rotd && (
        <>
          <SectionTitle title="Raga of the day" />
          <section className="card relative overflow-hidden p-5 sm:p-8">
            <Kolam className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 text-gold/10" />
            <div className="relative grid gap-6 lg:grid-cols-2 lg:gap-10">
              <div>
                <p className="eyebrow flex items-center gap-1.5">
                  <Sparkles size={13} aria-hidden /> {new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
                </p>
                <h3 className="mt-2 text-4xl font-medium sm:text-5xl">
                  <Link to={`/ragas/${rotd.id}`} className="hover:text-gold-soft">
                    {rotd.name}
                  </Link>
                </h3>
                {rotd.mood && <p className="mt-2 text-gold-soft">{rotd.mood}</p>}
                {rotd.description && <p className="mt-3 line-clamp-4 text-[0.95rem] leading-relaxed text-muted">{rotd.description}</p>}
                <Link to={`/ragas/${rotd.id}`} className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-gold hover:text-gold-soft">
                  Explore {rotd.name} <ArrowRight size={16} aria-hidden />
                </Link>
              </div>
              <div className="min-w-0">
                <ScalePlayer arohanam={rotd.arohanam} avarohanam={rotd.avarohanam} />
              </div>
            </div>
            {rotdTracks.length > 0 && (
              <div className="relative mt-5">
                <TrackList tracks={rotdTracks} limit={3} hideRaga context={`Raga · ${rotd.name}`} />
              </div>
            )}
          </section>
        </>
      )}

      {nextStep && (
        <>
          <SectionTitle title="Your listening journey" to="/journey" />
          <Link to="/journey" className="group relative block overflow-hidden rounded-3xl border border-line bg-gradient-to-r from-[color-mix(in_oklab,var(--kumkum)_22%,var(--surface))] to-[color-mix(in_oklab,var(--saffron)_14%,var(--surface))] p-5 sm:p-7">
            <KolamTexture className="text-gold" opacity={0.08} />
            <div className="relative flex flex-wrap items-center gap-5">
              <div className="relative grid h-16 w-16 shrink-0 place-items-center">
                <svg viewBox="0 0 36 36" className="h-16 w-16 -rotate-90" aria-hidden="true">
                  <circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--line-strong)" strokeWidth="3" />
                  <circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--gold)" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${journey.length ? (doneCount / journey.length) * 97.4 : 0} 97.4`} />
                </svg>
                <span className="absolute font-display text-lg">
                  {doneCount}/{journey.length}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="eyebrow">{doneCount === 0 ? 'Begin here' : doneCount === journey.length ? 'Journey complete' : `Up next · Step ${nextStep.week}`}</p>
                <p className="mt-1 font-display text-2xl leading-tight sm:text-3xl">{nextStep.title}</p>
                {nextStep.goal && <p className="mt-1 line-clamp-2 text-sm text-muted">{nextStep.goal}</p>}
              </div>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-text text-bg transition-transform group-hover:translate-x-1">
                <ArrowRight size={18} aria-hidden />
              </span>
            </div>
          </Link>
        </>
      )}

      {concerts.length > 0 && (
        <>
          <SectionTitle title="Full concerts" sub="Settle in for a whole kutcheri" />
          <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
            {concerts.map((t) => (
              <TrackTile key={t.id} id={t.id} title={t.title} sub={trackArtists(t)} onPlay={() => playQueue(concerts.map((c) => c.id), concerts.indexOf(t), 'Full concerts')} />
            ))}
          </div>
        </>
      )}

      {ragas.length > 0 && (
        <>
          <SectionTitle title="Ragas to know" to="/ragas" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ragas.slice(0, 6).map((r) => (
              <RagaCard key={r.id} raga={r} />
            ))}
          </div>
        </>
      )}

      {!artists.length && !tracks.length && (
        <div className="mt-8 space-y-3" aria-busy="true" aria-label="Loading library">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-24 w-full" />
          ))}
        </div>
      )}
    </Page>
  )
}
