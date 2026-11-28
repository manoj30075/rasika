import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowRight } from 'lucide-react'
import { ragas } from '../data'
import { ALL_MELAKARTAS, CHAKRAS, KATAPAYADI_EXAMPLES, type Melakarta } from '../lib/music'
import { ScalePlayer } from '../components/Scale'
import { Page, PageHeader } from '../components/ui'
import { parentMelakartaNumber } from './Ragas'

const TAU = Math.PI * 2
const pt = (r: number, a: number) => [Math.cos(a) * r, Math.sin(a) * r]
function wedge(r0: number, r1: number, a0: number, a1: number) {
  const [x0, y0] = pt(r1, a0)
  const [x1, y1] = pt(r1, a1)
  const [x2, y2] = pt(r0, a1)
  const [x3, y3] = pt(r0, a0)
  const large = a1 - a0 > Math.PI ? 1 : 0
  return `M${x0} ${y0} A${r1} ${r1} 0 ${large} 1 ${x1} ${y1} L${x2} ${y2} A${r0} ${r0} 0 ${large} 0 ${x3} ${y3} Z`
}
const CHAKRA_HUES = [38, 24, 8, 348, 322, 292, 262, 232, 205, 178, 150, 92]
const chakraColor = (c: number, l = 62, alpha = 1) => `hsl(${CHAKRA_HUES[c]} 62% ${l}% / ${alpha})`

function Wheel({ selected, onSelect, known }: { selected: number; onSelect: (n: number) => void; known: Set<number> }) {
  const start = -Math.PI / 2
  const step = TAU / 72
  return (
    <svg viewBox="-180 -180 360 360" className="mx-auto w-full max-w-[34rem] select-none" role="group" aria-label="Melakarta wheel: 72 parent ragas in 12 chakras">
      {/* madhyama halves */}
      <path d={wedge(54, 78, start, start + Math.PI)} fill="color-mix(in oklab, var(--gold) 16%, var(--surface))" stroke="var(--bg)" strokeWidth="1.5" />
      <path d={wedge(54, 78, start + Math.PI, start + TAU)} fill="color-mix(in oklab, var(--kumkum) 18%, var(--surface))" stroke="var(--bg)" strokeWidth="1.5" />
      <text x="66" y="4" textAnchor="middle" className="fill-[var(--text)] font-sans text-[9px] font-semibold">M₁</text>
      <text x="-66" y="4" textAnchor="middle" className="fill-[var(--text)] font-sans text-[9px] font-semibold">M₂</text>
      {/* chakras */}
      {CHAKRAS.map((c, i) => {
        const a0 = start + i * 6 * step
        const a1 = a0 + 6 * step
        const [tx, ty] = pt(97, (a0 + a1) / 2)
        const active = Math.floor((selected - 1) / 6) === i
        return (
          <g key={c.name}>
            <path d={wedge(80, 114, a0, a1)} fill={chakraColor(i, 50, active ? 0.5 : 0.22)} stroke="var(--bg)" strokeWidth="1.5" />
            <text x={tx} y={ty + 3} textAnchor="middle" className="pointer-events-none fill-[var(--text)] font-sans text-[8px] font-semibold" opacity={active ? 1 : 0.75}>
              {c.name}
            </text>
          </g>
        )
      })}
      {/* 72 melakartas */}
      {ALL_MELAKARTAS.map((m) => {
        const a0 = start + (m.number - 1) * step
        const a1 = a0 + step
        const [tx, ty] = pt(145, (a0 + a1) / 2)
        const isSel = m.number === selected
        const has = known.has(m.number)
        return (
          <g
            key={m.number}
            role="button"
            tabIndex={0}
            aria-label={`${m.number}. ${m.name}`}
            aria-pressed={isSel}
            onClick={() => onSelect(m.number)}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSelect(m.number))}
            className="cursor-pointer outline-none [&:focus-visible>path]:stroke-[var(--text)]"
          >
            <path d={wedge(116, isSel ? 176 : 170, a0, a1)} fill={isSel ? chakraColor(m.chakra, 60, 1) : chakraColor(m.chakra, 55, has ? 0.62 : 0.26)} stroke="var(--bg)" strokeWidth="1" style={{ transition: 'fill .2s, d .2s' }} />
            <text x={tx} y={ty + 3} textAnchor="middle" className="pointer-events-none font-sans text-[7.5px] font-bold" fill={isSel ? '#140f05' : 'var(--text)'} opacity={isSel || has ? 1 : 0.6}>
              {m.number}
            </text>
          </g>
        )
      })}
      <circle r="52" fill="var(--surface)" stroke="var(--line-strong)" />
      <text y="-10" textAnchor="middle" className="fill-[var(--faint)] font-sans text-[7px] font-semibold uppercase tracking-[0.2em]">Mela</text>
      <text y="16" textAnchor="middle" className="fill-[var(--gold)] font-display text-[30px]">{selected}</text>
      <text y="32" textAnchor="middle" className="fill-[var(--muted)] font-sans text-[7px]">{ALL_MELAKARTAS[selected - 1].chakraName}</text>
    </svg>
  )
}

function Detail({ m }: { m: Melakarta }) {
  const inData = ragas.find((r) => r.type === 'melakarta' && r.melakarta_number === m.number)
  const janyas = ragas.filter((r) => r.type !== 'melakarta' && parentMelakartaNumber(r) === m.number)
  return (
    <motion.div key={m.number} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <p className="eyebrow" style={{ color: chakraColor(m.chakra, 65) }}>
        No. {m.number} · {m.chakraName} chakra · {m.madhyama === 'M1' ? 'Shuddha madhyamam' : 'Prati madhyamam'}
      </p>
      <h2 className="mt-1.5 break-words text-[1.9rem] font-medium leading-tight sm:text-4xl xl:text-[2.6rem]">{m.name}</h2>
      {m.popular && <p className="mt-1 text-muted">Known on the concert stage as <span className="text-gold-soft">{m.popular}</span></p>}
      {m.isVivadi && <p className="mt-2 text-xs text-faint">A vivadi mela — it uses a “dissonant” pairing (such as R1–G1 or D3–N3), which makes it rarer in concerts.</p>}
      <div className="mt-4">
        <ScalePlayer arohanam={m.arohanam} avarohanam={m.avarohanam} />
      </div>
      {inData && (
        <Link to={`/ragas/${inData.id}`} className="btn btn-ghost mt-4">
          Open {inData.name} — notes &amp; recordings <ArrowRight size={16} aria-hidden />
        </Link>
      )}
      {janyas.length > 0 && (
        <div className="mt-5">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-faint">Janya ragas born of this scale</p>
          <div className="flex flex-wrap gap-2">
            {janyas.map((r) => (
              <Link key={r.id} to={`/ragas/${r.id}`} className="chip">
                {r.name}
              </Link>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  )
}

export default function MelakartaPage() {
  const [params, setParams] = useSearchParams()
  const raw = Number(params.get('m'))
  const selected = raw >= 1 && raw <= 72 ? Math.floor(raw) : 29
  const select = (n: number) => setParams({ m: String(n) }, { replace: true })
  const known = useMemo(() => {
    const s = new Set<number>()
    for (const r of ragas) {
      const n = parentMelakartaNumber(r)
      if (n) s.add(n)
    }
    return s
  }, [])

  return (
    <Page>
      <PageHeader
        eyebrow="Venkatamakhin's grand scheme"
        title="The 72 melakartas"
        lead="Every Carnatic raga traces back to one of 72 seven-note parent scales. Fix Sa and Pa, choose one of two Ma's, then pick one of six Ri–Ga pairs and one of six Dha–Ni pairs: 2 × 6 × 6 = 72. Tap any segment to hear it."
      />
      <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-10">
        <div className="lg:sticky lg:top-6">
          <Wheel selected={selected} onSelect={select} known={known} />
          <p className="mt-3 text-center text-xs text-faint">Brighter segments have notes or janya ragas in this library.</p>
        </div>
        <div className="min-w-0">
          <Detail m={ALL_MELAKARTAS[selected - 1]} />
        </div>
      </div>

      <h2 className="mb-1 mt-12 text-2xl font-medium">All twelve chakras</h2>
      <p className="mb-4 max-w-2xl text-sm text-muted">Each chakra holds six melas sharing the same Ri and Ga; only Dha and Ni change as you step through. Chakras 1–6 take the lower Ma (M1), 7–12 the sharper Ma (M2).</p>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {CHAKRAS.map((c, ci) => (
          <section key={c.name} className="card overflow-hidden p-4" aria-label={`${c.name} chakra`}>
            <div className="mb-2.5 flex items-baseline justify-between gap-2">
              <h3 className="text-lg font-medium" style={{ color: chakraColor(ci, 66) }}>
                {ci + 1}. {c.name}
              </h3>
              <span className="truncate text-xs text-faint">{c.meaning}</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {ALL_MELAKARTAS.slice(ci * 6, ci * 6 + 6).map((m) => (
                <button
                  key={m.number}
                  type="button"
                  aria-pressed={m.number === selected}
                  onClick={() => {
                    select(m.number)
                    window.scrollTo({ top: 0, behavior: 'smooth' })
                  }}
                  className="flex min-h-11 items-center gap-2 rounded-xl border px-2.5 text-left text-[0.8rem] transition-colors"
                  style={{
                    borderColor: m.number === selected ? chakraColor(ci, 60) : 'var(--line)',
                    background: m.number === selected ? chakraColor(ci, 50, 0.25) : known.has(m.number) ? chakraColor(ci, 50, 0.1) : 'transparent',
                  }}
                >
                  <span className="w-5 shrink-0 text-right font-display text-sm tabular-nums" style={{ color: chakraColor(ci, 66) }}>
                    {m.number}
                  </span>
                  <span className={`truncate ${known.has(m.number) ? 'font-medium' : 'text-muted'}`}>{m.popular ?? m.name}</span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>

      <section className="card mt-8 p-5 sm:p-7">
        <p className="eyebrow">A number hidden in a name</p>
        <h2 className="mt-1.5 text-2xl font-medium">The katapayadi trick</h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
          Melakarta names carry their own serial number. Under the old <em>katapayadi</em> code each Sanskrit consonant stands for a digit; read the digits of the first two syllables, reverse them, and you have the mela's number — which is why Kalyani is formally <em>Mecha</em>kalyani and Shankarabharanam is <em>Dheera</em>sankarabharanam.
        </p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {KATAPAYADI_EXAMPLES.map((k) => (
            <button key={k.name} type="button" onClick={() => (select(k.number), window.scrollTo({ top: 0, behavior: 'smooth' }))} className="rounded-2xl border border-line p-3.5 text-left transition-colors hover:border-gold">
              <span className="block font-display text-lg">{k.name}</span>
              <span className="mt-1 block text-xs text-muted">
                {k.syllables} <span className="text-faint">→</span> <span className="font-semibold text-gold-soft">{k.digits}</span>
              </span>
            </button>
          ))}
        </div>
      </section>
    </Page>
  )
}
