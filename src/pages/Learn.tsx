import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown, Search, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ExternalLink } from 'lucide-react'
import { concepts, concertParts, findArtist, instruments, listeningHabits, listeningResources, reading, talasData } from '../data'
import { TALAS } from '../lib/music'
import { TalaCounter } from '../components/TalaCounter'
import { EmptyState, Page, PageHeader } from '../components/ui'
import type { Loose } from '../types'

const TABS = [
  { id: 'talas', label: 'Talas' },
  { id: 'concert', label: 'The concert' },
  { id: 'listening', label: 'How to listen' },
  { id: 'instruments', label: 'Instruments' },
  { id: 'glossary', label: 'Glossary' },
] as const
type TabId = (typeof TABS)[number]['id']

const FALLBACK_ARC: Loose[] = [
  { name: 'Varnam', what_happens: 'A brisk opening étude that warms up voice, fingers and audience.', improvised: false },
  { name: 'Invocation & short kritis', what_happens: 'A piece on Ganesha, then a few compact kritis in contrasting ragas and tempos.', improvised: false },
  { name: 'Sub-main piece', what_happens: 'The first extended item: raga alapana, kriti, neraval and kalpanaswaram.', improvised: true },
  { name: 'Main piece', what_happens: 'The centrepiece in a major raga, explored at length and crowned by the percussion solo (tani avartanam).', improvised: true },
  { name: 'Ragam-Tanam-Pallavi', what_happens: 'In fuller concerts: pure improvisation around a single line of text.', improvised: true },
  { name: 'Tukkadas', what_happens: 'Lighter pieces — padams, javalis, bhajans, a tillana — to send you home humming.', improvised: false },
  { name: 'Mangalam', what_happens: 'A short benediction closes the kutcheri.', improvised: false },
]

function Glossary({ focus }: { focus: string | null }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<string | null>(focus)
  useEffect(() => {
    if (!focus) return
    setOpen(focus)
    const t = window.setTimeout(() => document.getElementById(`term-${focus}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 250)
    return () => window.clearTimeout(t)
  }, [focus])
  const list = useMemo(() => concepts.filter((c) => !q || `${c.term} ${c.short ?? ''}`.toLowerCase().includes(q.toLowerCase())), [q])
  if (!concepts.length) return <EmptyState title="The glossary is on its way">The research library has not been loaded yet.</EmptyState>
  let letter = ''
  return (
    <div>
      <label className="relative mb-4 block">
        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${concepts.length} terms…`} aria-label="Search glossary" className="h-11 w-full rounded-full border border-line bg-surface/70 pl-10 pr-4 text-sm outline-none placeholder:text-faint focus:border-gold" />
      </label>
      {list.length === 0 && <EmptyState title="No such term">Try a different spelling — Carnatic transliteration is famously flexible.</EmptyState>}
      <div className="lg:columns-2 lg:gap-6">
        {list.map((c) => {
          const l = c.term[0]?.toUpperCase() ?? ''
          const head = l !== letter ? l : null
          letter = l
          const isOpen = open === c.id
          return (
            <div key={c.id} className="break-inside-avoid">
              {head && <p className="mb-1 mt-4 font-display text-2xl text-gold first:mt-0">{head}</p>}
              <div id={`term-${c.id}`} className={`border-b border-line ${isOpen ? 'rounded-2xl border bg-surface/70 px-3' : ''}`}>
                <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : c.id)} className="flex w-full items-start gap-3 py-3 text-left">
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-lg leading-tight">{c.term}</span>
                    {c.short && <span className="mt-0.5 block text-sm leading-snug text-muted">{c.short}</span>}
                  </span>
                  {c.long && <ChevronDown size={18} className={`mt-1 shrink-0 text-faint transition-transform ${isOpen ? 'rotate-180' : ''}`} aria-hidden />}
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && c.long && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }} className="overflow-hidden">
                      <p className="pb-4 text-[0.94rem] leading-relaxed text-[color-mix(in_oklab,var(--text)_86%,var(--muted))]">{c.long}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function ConcertArc() {
  const parts = (concertParts.length ? concertParts.slice().sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0)) : FALLBACK_ARC) as Loose[]
  const s = (v: unknown) => (typeof v === 'string' && v.trim() ? v : null)
  return (
    <div>
      <p className="mb-6 max-w-2xl text-[0.96rem] leading-relaxed text-muted">
        A kutcheri follows an arc that Ariyakudi Ramanuja Iyengar shaped in the last century: it opens briskly, builds to one long improvised centrepiece, then relaxes into lighter pieces. Here is what happens, and what to listen for.
      </p>
      {/* intensity arc */}
      <div className="card mb-6 overflow-hidden p-4">
        <svg viewBox="0 0 600 120" className="w-full" role="img" aria-label="Intensity builds toward the main piece and then eases">
          <defs>
            <linearGradient id="arc-g" x1="0" x2="1">
              <stop offset="0" stopColor="var(--gold)" />
              <stop offset="0.62" stopColor="var(--kumkum)" />
              <stop offset="1" stopColor="var(--saffron)" />
            </linearGradient>
            <linearGradient id="arc-f" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="var(--gold)" stopOpacity="0.25" />
              <stop offset="1" stopColor="var(--gold)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M0 96 C 60 70, 90 84, 140 76 S 230 60, 290 44 S 370 6, 400 12 S 470 70, 520 86 S 580 100, 600 104 L600 120 L0 120 Z" fill="url(#arc-f)" />
          <path d="M0 96 C 60 70, 90 84, 140 76 S 230 60, 290 44 S 370 6, 400 12 S 470 70, 520 86 S 580 100, 600 104" fill="none" stroke="url(#arc-g)" strokeWidth="3" strokeLinecap="round" />
          {[
            [20, 'Varnam'],
            [150, 'Kritis'],
            [290, 'Sub-main'],
            [392, 'Main + tani'],
            [530, 'Tukkadas'],
          ].map(([x, l]) => (
            <text key={l} x={x as number} y="116" className="fill-[var(--faint)] font-sans text-[10px]" textAnchor="middle">
              {l}
            </text>
          ))}
        </svg>
      </div>
      <ol className="relative ml-3 space-y-4 border-l border-line-strong pl-7 sm:ml-5">
        {parts.map((p, i) => {
          const improvised = p.improvised === true
          return (
            <motion.li key={i} initial={{ opacity: 0, x: 10 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ duration: 0.3 }} className="relative">
              <span className={`absolute -left-[2.65rem] top-3 grid h-8 w-8 place-items-center rounded-full border font-display text-sm ${improvised ? 'border-kumkum bg-kumkum text-white' : 'border-gold bg-bg text-gold'}`} aria-hidden>
                {i + 1}
              </span>
              <div className="card p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h3 className="text-xl font-medium">{s(p.name) ?? s(p.title) ?? `Part ${i + 1}`}</h3>
                  {improvised && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-kumkum/15 px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wider text-kumkum">
                      <Sparkles size={11} aria-hidden /> Improvised
                    </span>
                  )}
                  {s(p.typical_duration) && <span className="text-xs text-faint">{s(p.typical_duration)}</span>}
                </div>
                {(s(p.what_happens) ?? s(p.description)) && <p className="mt-2 text-[0.94rem] leading-relaxed text-[color-mix(in_oklab,var(--text)_86%,var(--muted))]">{s(p.what_happens) ?? s(p.description)}</p>}
                {s(p.what_to_listen_for) && (
                  <p className="mt-2.5 border-l-2 border-gold pl-3 text-sm leading-relaxed text-muted">
                    <span className="font-semibold text-gold-soft">Listen for · </span>
                    {s(p.what_to_listen_for)}
                  </p>
                )}
              </div>
            </motion.li>
          )
        })}
      </ol>
    </div>
  )
}

function Talas() {
  const others = talasData.filter((t) => !TALAS.some((x) => x.id === String(t.id ?? '')))
  const s = (v: unknown) => (typeof v === 'string' && v.trim() ? v : null)
  return (
    <div>
      <p className="mb-5 max-w-2xl text-[0.96rem] leading-relaxed text-muted">
        Tala is the cycle of beats that the whole stage — and half the audience — keeps with the hand: claps, finger counts and waves. Start the counter, keep time on your knee, and you are doing what every rasika in the hall does.
      </p>
      <TalaCounter />
      {others.length > 0 && (
        <>
          <h2 className="mb-3 mt-10 text-2xl font-medium">Other talas you will meet</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {others.map((t, i) => (
              <div key={i} className="card p-4 sm:p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-lg font-medium">{s(t.name) ?? String(t.id)}</h3>
                  {t.beats != null && <span className="shrink-0 text-xs font-semibold text-gold">{String(t.beats)} beats</span>}
                </div>
                {s(t.structure) && <p className="mt-1 text-xs text-faint">{s(t.structure)}</p>}
                {s(t.description) && <p className="mt-2 text-sm leading-relaxed text-muted">{s(t.description)}</p>}
                {s(t.counting) && <p className="mt-2 text-sm leading-relaxed text-muted"><span className="font-semibold text-text">Counting: </span>{s(t.counting)}</p>}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

const READING_ORDER = ['start-here', 'history', 'lives', 'reference', 'film']
const READING_LABEL: Record<string, string> = { 'start-here': 'Start here', history: 'History', lives: 'Lives', reference: 'Reference', film: 'On film' }

function HowToListen() {
  const s = (v: unknown) => (typeof v === 'string' && v.trim() ? v : typeof v === 'number' ? String(v) : null)
  if (!listeningHabits.length && !reading.length && !listeningResources.length) return <EmptyState title="Listening notes are on their way">The research library has not been loaded yet.</EmptyState>
  const cats = [...new Set(reading.map((r) => s(r.category) ?? 'more'))].sort((a, b) => (READING_ORDER.indexOf(a) + 99) % 99 - (READING_ORDER.indexOf(b) + 99) % 99)
  return (
    <div>
      {listeningHabits.length > 0 && (
        <>
          <p className="mb-5 max-w-2xl text-[0.96rem] leading-relaxed text-muted">Seven small habits that turn hearing into listening. None of them needs theory — only attention.</p>
          <ol className="grid gap-3 sm:grid-cols-2">
            {listeningHabits.map((h, i) => (
              <li key={i} className="card relative overflow-hidden p-5">
                <span className="absolute -right-1 -top-4 font-display text-[5.5rem] leading-none text-gold/10" aria-hidden>
                  {i + 1}
                </span>
                <h3 className="relative pr-10 text-xl font-medium leading-snug">{s(h.title)}</h3>
                <p className="relative mt-2 text-sm leading-relaxed text-muted">{s(h.text) ?? s(h.description)}</p>
              </li>
            ))}
          </ol>
        </>
      )}
      {listeningResources.length > 0 && (
        <>
          <h2 className="mb-3 mt-10 text-2xl font-medium">Where to keep listening</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {listeningResources.map((r, i) => (
              <a key={i} href={s(r.url) ?? '#'} target="_blank" rel="noopener noreferrer" className="card group block p-4 transition-colors hover:border-gold">
                <span className="flex items-start justify-between gap-3">
                  <span className="font-medium leading-snug">{s(r.name) ?? s(r.title)}</span>
                  <ExternalLink size={15} className="mt-1 shrink-0 text-faint group-hover:text-gold" aria-hidden />
                </span>
                {s(r.note) && <span className="mt-1.5 block text-sm leading-relaxed text-muted">{s(r.note)}</span>}
              </a>
            ))}
          </div>
        </>
      )}
      {reading.length > 0 && (
        <>
          <h2 className="mb-1 mt-10 text-2xl font-medium">Further reading</h2>
          {cats.map((cat) => (
            <section key={cat}>
              <p className="eyebrow mb-2 mt-5">{READING_LABEL[cat] ?? cat}</p>
              <ul className="divide-y divide-line border-y border-line">
                {reading.filter((r) => (s(r.category) ?? 'more') === cat).map((r, i) => {
                  const url = s(r.url)
                  const title = <span className="font-display text-lg leading-snug">{s(r.title)}</span>
                  return (
                    <li key={i} className="py-3.5">
                      {url ? (
                        <a href={url} target="_blank" rel="noopener noreferrer" className="hover:text-gold-soft">
                          {title}
                        </a>
                      ) : (
                        title
                      )}
                      <p className="mt-0.5 text-xs text-faint">{[s(r.author), s(r.publisher), s(r.year)].filter(Boolean).join(' · ')}</p>
                      {s(r.note) && <p className="mt-1.5 text-sm leading-relaxed text-muted">{s(r.note)}</p>}
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </>
      )}
    </div>
  )
}

function Instruments() {
  const s = (v: unknown) => (typeof v === 'string' && v.trim() ? v : null)
  if (!instruments.length) return <EmptyState title="Instrument notes are on their way">The research library has not been loaded yet.</EmptyState>
  return (
    <div>
      <p className="mb-5 max-w-2xl text-[0.96rem] leading-relaxed text-muted">The Carnatic stage is small: a lead voice or instrument, a violin that shadows it, and percussion that converses with both — all over the steady drone of the tambura.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {instruments.map((ins, i) => {
          const players = Array.isArray(ins.notable_players) ? (ins.notable_players as unknown[]).filter((x): x is string => typeof x === 'string') : []
          return (
            <div key={i} className="card p-4 sm:p-5">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-xl font-medium">{s(ins.name) ?? String(ins.id)}</h3>
                {s(ins.category) && <span className="shrink-0 rounded-full border border-line-strong px-2 py-0.5 text-[0.62rem] font-semibold uppercase tracking-wider text-faint">{s(ins.category)}</span>}
              </div>
              {s(ins.role) && <p className="mt-1 text-sm text-gold-soft">{s(ins.role)}</p>}
              {s(ins.description) && <p className="mt-2 text-sm leading-relaxed text-muted">{s(ins.description)}</p>}
              {players.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {players.map((p) => {
                    const a = findArtist(p)
                    return a ? (
                      <Link key={p} to={`/artists/${a.id}`} className="chip !min-h-8 !py-1 !text-xs">
                        {a.name}
                      </Link>
                    ) : (
                      <span key={p} className="chip !min-h-8 !cursor-default !py-1 !text-xs">{p}</span>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default function LearnPage() {
  const [params, setParams] = useSearchParams()
  const raw = params.get('tab')
  const tab: TabId = TABS.some((t) => t.id === raw) ? (raw as TabId) : 'talas'
  return (
    <Page>
      <PageHeader eyebrow="Listen deeper" title="Learn" lead="You don't need theory to love this music — but a few ideas make the listening richer. Keep time with a tala, follow the shape of a concert, and look up the words rasikas use." />
      <div className="no-scrollbar -mx-4 mb-6 flex gap-1.5 overflow-x-auto px-4" role="tablist" aria-label="Learn sections">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className="chip !min-h-10 !px-4 !text-sm" onClick={() => setParams({ tab: t.id }, { replace: true })}>
            {t.label}
          </button>
        ))}
      </div>
      <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} role="tabpanel">
        {tab === 'talas' && <Talas />}
        {tab === 'concert' && <ConcertArc />}
        {tab === 'listening' && <HowToListen />}
        {tab === 'instruments' && <Instruments />}
        {tab === 'glossary' && <Glossary focus={params.get('term')} />}
      </motion.div>
    </Page>
  )
}
