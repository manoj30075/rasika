import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { Play, Square, Waves } from 'lucide-react'
import { parseScale, SA_PITCHES, SOLFA, SWARA_FULL, swaraFrequency, type SwaraToken } from '../lib/music'
import { playTone, tanpura } from '../lib/audio'
import { usePrefs } from '../store/player'

const HUE: Record<string, string> = {
  S: 'var(--gold)',
  R: 'var(--saffron)',
  G: 'var(--kumkum)',
  M: '#b07be0',
  P: 'var(--gold)',
  D: 'var(--leaf)',
  N: '#5aa7e0',
}

export function SwaraChip({ t, active, onClick, size = 'md' }: { t: SwaraToken; active?: boolean; onClick?: () => void; size?: 'sm' | 'md' }) {
  const color = HUE[t.letter] ?? 'var(--gold)'
  const dim = size === 'sm' ? 'h-9 min-w-9 text-sm' : 'h-10 min-w-9 text-base sm:h-14 sm:min-w-14 sm:text-xl'
  const label = `${SWARA_FULL[t.swara] ?? SOLFA[t.letter] ?? t.swara}${t.octave === 1 ? ', upper octave' : t.octave === -1 ? ', lower octave' : ''}`
  const Tag = onClick ? motion.button : motion.span
  return (
    <Tag
      {...(onClick ? { type: 'button' as const, onClick, 'aria-label': `Play ${label}` } : { role: 'img', 'aria-label': label })}
      title={label}
      animate={active ? { scale: 1.14, y: -3 } : { scale: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 500, damping: 22 }}
      className={`relative inline-grid shrink-0 place-items-center rounded-xl border px-1 font-display font-medium sm:rounded-2xl sm:px-1.5 ${dim}`}
      style={{
        borderColor: active ? color : `color-mix(in oklab, ${color} 45%, transparent)`,
        background: active ? `color-mix(in oklab, ${color} 34%, var(--surface))` : `color-mix(in oklab, ${color} 11%, var(--surface))`,
        color: `color-mix(in oklab, ${color} 70%, var(--text))`,
        boxShadow: active ? `0 8px 24px -8px ${color}` : undefined,
      }}
    >
      {t.octave === 1 && <span className="absolute left-1/2 top-1 h-1 w-1 -translate-x-1/2 rounded-full bg-current" aria-hidden />}
      <span aria-hidden>
        {t.letter}
        {t.variant && <sub className="ml-px font-sans text-[0.58em] font-semibold opacity-80">{t.variant}</sub>}
      </span>
      {t.octave === -1 && <span className="absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-current" aria-hidden />}
    </Tag>
  )
}

export function SwaraRow({ scale, size = 'sm' }: { scale?: string | null; size?: 'sm' | 'md' }) {
  const tokens = useMemo(() => parseScale(scale), [scale])
  if (!tokens.length) return scale ? <span className="font-mono text-sm text-muted">{scale}</span> : null
  return (
    <span className="flex flex-wrap gap-1.5">
      {tokens.map((t, i) => (
        <SwaraChip key={i} t={t} size={size} />
      ))}
    </span>
  )
}

/** Interactive arohanam/avarohanam with WebAudio playback and a tanpura drone. */
export function ScalePlayer({ arohanam, avarohanam }: { arohanam?: string | null; avarohanam?: string | null }) {
  const aro = useMemo(() => parseScale(arohanam), [arohanam])
  const ava = useMemo(() => parseScale(avarohanam), [avarohanam])
  const saIndex = usePrefs((s) => s.saIndex)
  const setSaIndex = usePrefs((s) => s.setSaIndex)
  const sa = SA_PITCHES[saIndex]?.freq ?? SA_PITCHES[2].freq
  const [active, setActive] = useState<{ row: 0 | 1; i: number } | null>(null)
  const [playing, setPlaying] = useState(false)
  const [drone, setDrone] = useState(false)
  const [slow, setSlow] = useState(false)
  const timers = useRef<number[]>([])

  const stop = () => {
    timers.current.forEach((t) => window.clearTimeout(t))
    timers.current = []
    setPlaying(false)
    setActive(null)
  }
  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t))
      tanpura.stop()
    },
    [],
  )
  useEffect(() => {
    tanpura.setSa(sa)
  }, [sa])

  const play = () => {
    if (playing) return stop()
    const step = slow ? 0.72 : 0.42
    const seq: { row: 0 | 1; i: number; t: SwaraToken }[] = [...aro.map((t, i) => ({ row: 0 as const, i, t })), ...ava.map((t, i) => ({ row: 1 as const, i, t }))]
    if (!seq.length) return
    setPlaying(true)
    let at = 0.05
    seq.forEach((s, n) => {
      if (n === aro.length && aro.length) at += step * 0.8
      const f = swaraFrequency(s.t, sa)
      if (f) playTone(f, at, step * 1.25)
      timers.current.push(window.setTimeout(() => setActive({ row: s.row, i: s.i }), at * 1000))
      at += step
    })
    timers.current.push(window.setTimeout(stop, at * 1000 + 300))
  }

  const tap = (t: SwaraToken, row: 0 | 1, i: number) => {
    const f = swaraFrequency(t, sa)
    if (f) playTone(f, 0, 0.8)
    setActive({ row, i })
    window.setTimeout(() => setActive((a) => (a && a.row === row && a.i === i ? null : a)), 380)
  }

  const toggleDrone = () => {
    if (drone) tanpura.stop()
    else tanpura.start(sa)
    setDrone(!drone)
  }

  if (!aro.length && !ava.length) {
    if (!arohanam && !avarohanam) return null
    return (
      <div className="card p-5 text-sm text-muted">
        {arohanam && <p>Arohanam: <span className="font-mono text-text">{arohanam}</span></p>}
        {avarohanam && <p className="mt-1">Avarohanam: <span className="font-mono text-text">{avarohanam}</span></p>}
      </div>
    )
  }

  const rows: [string, string, SwaraToken[], 0 | 1][] = [
    ['Arohanam', 'ascent', aro, 0],
    ['Avarohanam', 'descent', ava, 1],
  ]

  return (
    <div className="card relative overflow-hidden p-4 sm:p-6">
      <div className="space-y-4">
        {rows.map(([label, hint, tokens, row]) =>
          tokens.length ? (
            <div key={label}>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-faint">
                {label} <span className="font-normal normal-case tracking-normal">· {hint}</span>
              </p>
              <div className="flex flex-wrap gap-1 sm:gap-2">
                {tokens.map((t, i) => (
                  <SwaraChip key={i} t={t} active={active?.row === row && active.i === i} onClick={() => tap(t, row, i)} />
                ))}
              </div>
            </div>
          ) : null,
        )}
      </div>
      <div className="hairline my-4" />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-gold" onClick={play} aria-label={playing ? 'Stop scale' : 'Play scale'}>
          {playing ? <Square size={15} fill="currentColor" aria-hidden /> : <Play size={16} fill="currentColor" aria-hidden />}
          {playing ? 'Stop' : 'Hear the scale'}
        </button>
        <button type="button" className="chip" aria-pressed={drone} onClick={toggleDrone}>
          <Waves size={15} aria-hidden /> Tanpura
        </button>
        <button type="button" className="chip" aria-pressed={slow} onClick={() => setSlow(!slow)}>
          Slow
        </button>
        <label className="chip ml-auto !pr-1.5">
          <span className="text-faint">Sa</span>
          <select value={saIndex} onChange={(e) => setSaIndex(Number(e.target.value))} aria-label="Pitch of Sa (sruti)" className="cursor-pointer rounded-full bg-transparent py-1 pl-1 pr-1 font-semibold text-text outline-none">
            {SA_PITCHES.map((p, i) => (
              <option key={p.label} value={i} className="bg-surface text-text">
                {p.label} · {p.kattai} kattai
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-faint">Tap any swara to hear it. Tones use plain just-intonation pitches — a raga truly lives in its gamakas (oscillations and glides), which a scale can only hint at.</p>
    </div>
  )
}
