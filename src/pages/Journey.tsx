import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Check, ChevronDown, Compass, Play, RotateCcw } from 'lucide-react'
import { findArtist, findComposer, findRaga, findTrackForPiece, journey, thumb, trackArtists, trackForJourneyItem, tracksByRaga } from '../data'
import { usePlayer, usePrefs } from '../store/player'
import { KolamTexture, Equalizer } from '../components/Motifs'
import { EmptyState, Img, Page, PageHeader } from '../components/ui'
import { YouTubeGlyph, YouTubeHandoffLink } from '../components/Background'
import type { JourneyStep, Track } from '../types'

/** Resolve each listening item of a step to a playable recording (explicit tag first, then best fuzzy match). */
export function resolveStep(step: JourneyStep): (Track | undefined)[] {
  return step.listening.map((item, idx) => {
    const tagged = trackForJourneyItem(step.week, idx)
    if (tagged) return tagged
    const artist = findArtist(item.artist)
    const raga = findRaga(item.raga)
    const t = findTrackForPiece(item.title, { artistId: artist?.id, ragaId: raga?.id })
    if (t && (!raga || !t.raga_id || t.raga_id === raga.id)) return t
    return undefined
  })
}

function StepCard({ step, index, open, onToggle }: { step: JourneyStep; index: number; open: boolean; onToggle: () => void }) {
  const key = `w${step.week}`
  const done = usePrefs((s) => !!s.journeyDone[key])
  const setDone = usePrefs((s) => s.setJourneyDone)
  const playQueue = usePlayer((s) => s.playQueue)
  const currentId = usePlayer((s) => s.queue[s.index])
  const isPlaying = usePlayer((s) => s.isPlaying)
  const resolved = useMemo(() => resolveStep(step), [step])
  const extra = useMemo(() => {
    const have = new Set(resolved.filter(Boolean).map((t) => t!.id))
    return step.ragas.flatMap((r) => tracksByRaga(findRaga(r)?.id ?? r).filter((t) => !have.has(t.id)).slice(0, 2)).slice(0, 4)
  }, [step, resolved])
  const playable = resolved.filter((t): t is Track => !!t)
  const queueIds = [...playable, ...(playable.length < 3 ? extra : [])].map((t) => t.id)
  const context = `Journey · Step ${step.week}`

  return (
    <li className="relative">
      <span
        className={`absolute -left-[2.72rem] top-4 z-10 grid h-9 w-9 place-items-center rounded-full border-2 font-display text-base transition-colors sm:-left-[3.2rem] ${
          done ? 'border-leaf bg-leaf text-white' : open ? 'border-gold bg-gold text-on-gold' : 'border-line-strong bg-bg text-muted'
        }`}
        aria-hidden
      >
        {done ? <Check size={17} strokeWidth={3} /> : index + 1}
      </span>
      <div className={`card overflow-hidden transition-colors ${open ? '!border-line-strong' : ''}`}>
        <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-start gap-3 p-4 text-left sm:p-5">
          <span className="min-w-0 flex-1">
            <span className="eyebrow !text-faint">
              Step {step.week}
              {done && <span className="ml-2 text-leaf">· Completed</span>}
            </span>
            <span className="mt-1 block font-display text-[1.35rem] font-medium leading-tight sm:text-2xl">{step.title}</span>
            {step.goal && <span className={`mt-1.5 block text-sm leading-relaxed text-muted ${open ? '' : 'line-clamp-2'}`}>{step.goal}</span>}
          </span>
          <ChevronDown size={20} className={`mt-1 shrink-0 text-faint transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
        </button>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.28 }} className="overflow-hidden">
              <div className="border-t border-line p-4 sm:p-5">
                {step.ragas.length > 0 && (
                  <div className="mb-4 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-[0.16em] text-faint">Ragas</span>
                    {step.ragas.map((r) => {
                      const raga = findRaga(r)
                      return raga ? (
                        <Link key={r} to={`/ragas/${raga.id}`} className="chip !min-h-8 !py-1">
                          {raga.name}
                        </Link>
                      ) : (
                        <span key={r} className="chip !min-h-8 !cursor-default !py-1 capitalize">{r}</span>
                      )
                    })}
                  </div>
                )}

                <ul className="space-y-2">
                  {step.listening.map((item, i) => {
                    const t = resolved[i]
                    const raga = findRaga(item.raga)
                    const comp = findComposer(item.composer)
                    const cur = t && currentId === t.id
                    const sameArtist = t && item.artist ? t.artist_ids.includes(findArtist(item.artist)?.id ?? '-') : true
                    return (
                      <li key={i} className={`flex gap-3 rounded-2xl border p-3 ${cur ? 'border-gold bg-[color-mix(in_oklab,var(--gold)_9%,transparent)]' : 'border-line'}`}>
                        {t ? (
                          <button type="button" onClick={() => playQueue(queueIds, queueIds.indexOf(t.id), context)} aria-label={`Play ${item.title}`} className="group relative h-14 w-20 shrink-0 overflow-hidden rounded-xl">
                            <Img src={thumb(t.id)} className="h-full w-full" />
                            <span className="absolute inset-0 grid place-items-center bg-black/45 text-white">{cur && isPlaying ? <Equalizer /> : <Play size={18} fill="currentColor" aria-hidden />}</span>
                          </button>
                        ) : (
                          <span className="grid h-14 w-20 shrink-0 place-items-center rounded-xl border border-dashed border-line-strong text-[0.6rem] uppercase tracking-wider text-faint">Seek it out</span>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="font-medium leading-snug">{item.title}</p>
                          <p className="mt-0.5 text-xs text-muted">
                            {[raga?.name ?? item.raga, comp?.name ?? item.composer, item.artist].filter(Boolean).join(' · ')}
                          </p>
                          {item.why && <p className="mt-1.5 text-sm leading-relaxed text-[color-mix(in_oklab,var(--text)_80%,var(--muted))]">{item.why}</p>}
                          {t && !sameArtist && <p className="mt-1 text-xs text-faint">Playing a version by {trackArtists(t)}.</p>}
                          {!t && (
                            <a href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${item.title} ${item.artist ?? ''}`)}`} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-xs text-gold underline underline-offset-4">
                              Search on YouTube
                            </a>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ul>

                {step.notes && <p className="mt-4 border-l-2 border-gold pl-3 text-sm leading-relaxed text-muted">{step.notes}</p>}

                <div className="mt-5 flex flex-wrap items-center gap-2">
                  {queueIds.length > 0 && (
                    <button type="button" className="btn btn-gold" onClick={() => playQueue(queueIds, 0, context)}>
                      <Play size={16} fill="currentColor" aria-hidden /> Play this step
                    </button>
                  )}
                  {queueIds.length > 0 && (
                    <YouTubeHandoffLink ids={queueIds} className="btn btn-ghost">
                      <YouTubeGlyph /> Play in YouTube
                    </YouTubeHandoffLink>
                  )}
                  <button type="button" className={`btn ${done ? 'btn-ghost !border-leaf !text-leaf' : 'btn-ghost'}`} aria-pressed={done} onClick={() => setDone(key, !done)}>
                    <Check size={16} aria-hidden /> {done ? 'Completed' : 'Mark as complete'}
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </li>
  )
}

export default function JourneyPage() {
  const journeyDone = usePrefs((s) => s.journeyDone)
  const doneCount = journey.filter((j) => journeyDone[`w${j.week}`]).length
  const firstOpen = journey.find((j) => !journeyDone[`w${j.week}`])?.week ?? journey[0]?.week ?? null
  const [open, setOpen] = useState<number | null>(firstOpen)
  const pct = journey.length ? (doneCount / journey.length) * 100 : 0

  return (
    <Page className="max-w-4xl">
      <PageHeader eyebrow="A guided path" title="The Listening Journey" lead="A step-by-step way back into Carnatic music — from familiar favourites to the long-form improvisation at the heart of a concert. Go at your own pace; your progress is saved on this device." />
      {journey.length === 0 ? (
        <EmptyState icon={<Compass size={28} />} title="The journey is being mapped">The research library has not been loaded yet.</EmptyState>
      ) : (
        <>
          <div className="relative mb-8 overflow-hidden rounded-3xl border border-line bg-gradient-to-r from-[color-mix(in_oklab,var(--kumkum)_20%,var(--surface))] to-[color-mix(in_oklab,var(--saffron)_14%,var(--surface))] p-5">
            <KolamTexture className="text-gold" opacity={0.08} />
            <div className="relative flex items-center gap-4">
              <div className="min-w-0 flex-1">
                <p className="font-display text-2xl">
                  {doneCount === 0 ? 'Ready when you are' : doneCount === journey.length ? 'Journey complete — welcome home' : `${doneCount} of ${journey.length} steps complete`}
                </p>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-line-strong" role="progressbar" aria-valuemin={0} aria-valuemax={journey.length} aria-valuenow={doneCount} aria-label="Journey progress">
                  <motion.div className="h-full rounded-full bg-gradient-to-r from-gold to-saffron" initial={false} animate={{ width: `${pct}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
                </div>
              </div>
              {doneCount > 0 && (
                <button type="button" className="icon-btn border border-line-strong" aria-label="Reset progress" title="Reset progress" onClick={() => journey.forEach((j) => usePrefs.getState().setJourneyDone(`w${j.week}`, false))}>
                  <RotateCcw size={17} aria-hidden />
                </button>
              )}
            </div>
          </div>
          <ol className="relative ml-4 space-y-4 border-l-2 border-dashed border-line-strong pl-7 sm:ml-5 sm:pl-9">
            {journey.map((step, i) => (
              <StepCard key={step.week} step={step} index={i} open={open === step.week} onToggle={() => setOpen(open === step.week ? null : step.week)} />
            ))}
          </ol>
        </>
      )}
    </Page>
  )
}
