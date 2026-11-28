import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { CalendarDays, ExternalLink, Radio, Ticket, Utensils } from 'lucide-react'
import { artistById, findArtist, season } from '../data'
import { Kolam, KolamTexture } from '../components/Motifs'
import { humanize, Rich } from '../components/Rich'
import { EmptyState, Page, Sources } from '../components/ui'
import type { Loose } from '../types'

const s = (v: unknown) => (typeof v === 'string' && v.trim() ? v : typeof v === 'number' ? String(v) : null)
const list = (v: unknown): Loose[] => (Array.isArray(v) ? (v.filter((x) => x && typeof x === 'object') as Loose[]) : [])
const KNOWN = new Set(['name', 'title', 'when', 'summary', 'scale', 'why_margazhi', 'timeline', 'sabhas', 'awards', 'sangita_kalanidhi_recent', 'day_at_the_academy', 'etiquette', 'attending', 'streaming', 'controversy_2024', 'related_festivals', 'sources', 'id', 'tagline', 'subtitle'])

function H({ children, sub }: { children: string; sub?: string }) {
  return (
    <div className="mb-4 mt-12">
      <h2 className="text-2xl font-medium sm:text-[1.75rem]">{children}</h2>
      {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
    </div>
  )
}

export default function SeasonPage() {
  const d = season
  const keys = Object.keys(d)
  const timeline = list(d.timeline)
  const sabhas = list(d.sabhas)
  const awards = list(d.awards)
  const kalanidhis = list(d.sangita_kalanidhi_recent).sort((a, b) => Number(b.year) - Number(a.year))
  const day = d.day_at_the_academy && typeof d.day_at_the_academy === 'object' ? (d.day_at_the_academy as Loose) : null
  const etiquette = Array.isArray(d.etiquette) ? d.etiquette.filter((x): x is string => typeof x === 'string') : []
  const festivals = list(d.related_festivals)
  const sources = Array.isArray(d.sources) ? d.sources.filter((x): x is string => typeof x === 'string') : []
  const extra = keys.filter((k) => !KNOWN.has(k) && d[k] != null && d[k] !== '')
  const month = new Date().getMonth()

  return (
    <Page className="max-w-5xl">
      <section className="relative overflow-hidden rounded-[2rem] border border-line bg-gradient-to-br from-[#4a1226] via-[#2a1340] to-[#161233] px-5 py-9 text-[#f3ecdf] sm:px-10 sm:py-14">
        <KolamTexture className="text-[#e3b563]" opacity={0.12} />
        <Kolam className="pointer-events-none absolute -bottom-24 -right-20 h-80 w-80 text-[#e3b563]/25" strokeWidth={0.8} />
        <div className="relative max-w-2xl">
          <p className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-[#e3b563]">Margazhi in Madras{month === 11 ? ' · happening now' : month === 10 ? ' · beginning now' : ''}</p>
          <h1 className="mt-3 text-[2.4rem] font-medium leading-[1.03] sm:text-6xl">{s(d.name) ?? s(d.title) ?? 'The December Season'}</h1>
          {s(d.when) && (
            <p className="mt-3 inline-flex items-center gap-2 text-sm text-[#f1d59a]">
              <CalendarDays size={16} aria-hidden /> {s(d.when)}
            </p>
          )}
          <p className="mt-4 text-[0.97rem] leading-relaxed text-[#cfc6dd] sm:text-lg">
            {s(d.summary) ?? 'For a few weeks each winter, Chennai becomes one of the largest classical music festivals on earth — thousands of concerts, dozens of sabhas, and filter coffee in every canteen.'}
          </p>
        </div>
      </section>

      {keys.length === 0 && (
        <div className="mt-8">
          <EmptyState icon={<CalendarDays size={28} />} title="Season notes are on their way">The research library has not been loaded yet.</EmptyState>
        </div>
      )}

      {(s(d.scale) || s(d.why_margazhi)) && (
        <div className="mt-6 grid gap-3 md:grid-cols-2">
          {s(d.scale) && (
            <div className="card p-5">
              <p className="eyebrow">How big is it?</p>
              <p className="mt-2 font-display text-lg leading-relaxed">{s(d.scale)}</p>
            </div>
          )}
          {s(d.why_margazhi) && (
            <div className="card p-5">
              <p className="eyebrow">Why Margazhi?</p>
              <p className="mt-2 font-display text-lg leading-relaxed">{s(d.why_margazhi)}</p>
            </div>
          )}
        </div>
      )}

      {day && (
        <>
          <H sub={s(day.year) ? `The ${s(day.year)} pattern at the Music Academy` : undefined}>A day at the Academy</H>
          <div className="card overflow-hidden">
            <ul className="divide-y divide-line">
              {list(day.slots).map((slot, i) => (
                <li key={i} className="flex items-center gap-4 px-4 py-3.5 sm:px-6">
                  <span className="w-28 shrink-0 font-display text-base text-gold-soft sm:w-40 sm:text-lg">{s(slot.time)}</span>
                  <span className="min-w-0 flex-1 text-sm sm:text-base">{s(slot.what)}</span>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-wider ${slot.ticketed ? 'bg-kumkum/15 text-kumkum' : 'bg-leaf/15 text-leaf'}`}>{slot.ticketed ? 'Ticketed' : 'Free'}</span>
                </li>
              ))}
            </ul>
            {s(day.note) && <p className="border-t border-line bg-[color-mix(in_oklab,var(--gold)_7%,transparent)] px-4 py-3.5 text-sm leading-relaxed sm:px-6">{s(day.note)}</p>}
            {s(day.canteen) && (
              <p className="flex gap-3 border-t border-line px-4 py-3.5 text-sm leading-relaxed text-muted sm:px-6">
                <Utensils size={17} className="mt-0.5 shrink-0 text-gold" aria-hidden /> {s(day.canteen)}
              </p>
            )}
          </div>
        </>
      )}

      {(s(d.attending) || s(d.streaming)) && (
        <div className="mt-6 grid gap-3 md:grid-cols-2">
          {s(d.attending) && (
            <div className="card p-5">
              <p className="eyebrow flex items-center gap-1.5">
                <Ticket size={14} aria-hidden /> Going in person
              </p>
              <p className="mt-2 text-[0.94rem] leading-relaxed text-muted">{s(d.attending)}</p>
            </div>
          )}
          {s(d.streaming) && (
            <div className="card p-5">
              <p className="eyebrow flex items-center gap-1.5">
                <Radio size={14} aria-hidden /> Watching from afar
              </p>
              <p className="mt-2 text-[0.94rem] leading-relaxed text-muted">{s(d.streaming)}</p>
            </div>
          )}
        </div>
      )}

      {etiquette.length > 0 && (
        <>
          <H sub="How the regulars do it">Sabha etiquette</H>
          <ol className="grid gap-2.5 sm:grid-cols-2">
            {etiquette.map((e, i) => (
              <li key={i} className="flex gap-3.5 rounded-2xl border border-line p-4">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[color-mix(in_oklab,var(--gold)_16%,transparent)] font-display text-gold">{i + 1}</span>
                <span className="pt-1 text-[0.94rem] leading-relaxed">{e}</span>
              </li>
            ))}
          </ol>
        </>
      )}

      {timeline.length > 0 && (
        <>
          <H>How the Season grew</H>
          <ol className="relative ml-2 space-y-5 border-l border-line-strong pl-6 sm:ml-24">
            {timeline.map((t, i) => (
              <motion.li key={i} initial={{ opacity: 0, x: 8 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: '-30px' }} className="relative">
                <span className="absolute -left-[1.85rem] top-1.5 h-2.5 w-2.5 rounded-full bg-gold ring-4 ring-bg" aria-hidden />
                <span className="font-display text-xl text-gold-soft sm:absolute sm:-left-[7.2rem] sm:top-0 sm:w-16 sm:text-right">{s(t.year)}</span>
                <p className="text-[0.95rem] leading-relaxed text-[color-mix(in_oklab,var(--text)_86%,var(--muted))]">{s(t.event) ?? s(t.text)}</p>
              </motion.li>
            ))}
          </ol>
        </>
      )}

      {sabhas.length > 0 && (
        <>
          <H sub="The organisations that host the concerts">The sabhas</H>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {sabhas.map((sb, i) => {
              const url = s(sb.url)
              const inner = (
                <>
                  <span className="flex items-start justify-between gap-2">
                    <span className="font-display text-lg font-medium leading-snug">{s(sb.name)}</span>
                    {s(sb.founded) && <span className="shrink-0 rounded-full border border-line-strong px-2 py-0.5 text-[0.65rem] font-semibold text-gold">est. {s(sb.founded)}</span>}
                  </span>
                  {s(sb.venue) && <span className="mt-1 block text-xs text-faint">{s(sb.venue)}</span>}
                  {s(sb.note) && <span className="mt-2 block text-sm leading-relaxed text-muted">{s(sb.note)}</span>}
                  {url && (
                    <span className="mt-2.5 inline-flex items-center gap-1 text-xs font-medium text-gold">
                      Website <ExternalLink size={12} aria-hidden />
                    </span>
                  )}
                </>
              )
              return url ? (
                <a key={i} href={url} target="_blank" rel="noopener noreferrer" className="card block p-4 transition-colors hover:border-gold">
                  {inner}
                </a>
              ) : (
                <div key={i} className="card p-4">
                  {inner}
                </div>
              )
            })}
          </div>
        </>
      )}

      {kalanidhis.length > 0 && (
        <>
          <H sub="The Music Academy's highest title, year by year">Recent Sangita Kalanidhis</H>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {kalanidhis.map((k, i) => {
              const a = (s(k.artist_id) && artistById.get(s(k.artist_id)!)) || findArtist(s(k.name))
              const body = (
                <>
                  <span className="w-14 shrink-0 font-display text-xl text-gold">{s(k.year)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{s(k.name) ?? '—'}</span>
                    {s(k.note) && <span className="block text-xs text-muted">{s(k.note)}</span>}
                  </span>
                </>
              )
              return a ? (
                <Link key={i} to={`/artists/${a.id}`} className="flex min-h-14 items-center rounded-2xl border border-gold/40 bg-[color-mix(in_oklab,var(--gold)_8%,transparent)] px-4 py-2 transition-colors hover:border-gold">
                  {body}
                </Link>
              ) : (
                <div key={i} className="flex min-h-14 items-center rounded-2xl border border-line px-4 py-2">
                  {body}
                </div>
              )
            })}
          </div>
          {s(d.controversy_2024) && (
            <div className="mt-3 rounded-2xl border border-kumkum/40 bg-kumkum/[0.07] p-5">
              <p className="eyebrow !text-kumkum">2024 · a contested title</p>
              <p className="mt-2 text-[0.94rem] leading-relaxed text-[color-mix(in_oklab,var(--text)_86%,var(--muted))]">{s(d.controversy_2024)}</p>
            </div>
          )}
        </>
      )}

      {awards.length > 0 && (
        <>
          <H>Season honours</H>
          <div className="grid gap-3 sm:grid-cols-2">
            {awards.map((a, i) => (
              <div key={i} className="card p-4 sm:p-5">
                <h3 className="font-display text-lg font-medium">{s(a.name)}</h3>
                <p className="mt-0.5 text-xs text-gold">{[s(a.by), s(a.since) && `since ${s(a.since)}`].filter(Boolean).join(' · ')}</p>
                {s(a.note) && <p className="mt-2 text-sm leading-relaxed text-muted">{s(a.note)}</p>}
              </div>
            ))}
          </div>
        </>
      )}

      {festivals.length > 0 && (
        <>
          <H sub="If December is not possible">Other festivals worth a journey</H>
          <div className="grid gap-3 sm:grid-cols-2">
            {festivals.map((f, i) => (
              <div key={i} className="card p-4 sm:p-5">
                <h3 className="font-display text-lg font-medium">{s(f.name)}</h3>
                <p className="mt-0.5 text-xs text-gold">{[s(f.place), s(f.when)].filter(Boolean).join(' · ')}</p>
                {s(f.note) && <p className="mt-2 text-sm leading-relaxed text-muted">{s(f.note)}</p>}
                {s(f.url) && (
                  <a href={s(f.url)!} target="_blank" rel="noopener noreferrer" className="mt-2.5 inline-flex min-h-8 items-center gap-1 text-xs font-medium text-gold hover:underline">
                    Website <ExternalLink size={12} aria-hidden />
                  </a>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {extra.map((k) => (
        <section key={k}>
          <H>{humanize(k)}</H>
          <Rich value={d[k]} />
        </section>
      ))}
      <Sources urls={sources} />
    </Page>
  )
}
