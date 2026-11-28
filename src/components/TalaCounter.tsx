import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { Hand, Minus, Pause, Play, Plus, Volume2, VolumeX } from 'lucide-react'
import { TALAS, type Kriya, type TalaDef } from '../lib/music'
import { getAudio, playClick } from '../lib/audio'
import { talasData } from '../data'

const KRIYA_LABEL: Record<Kriya, string> = { clap: 'Clap', wave: 'Wave', finger: 'Finger', rest: '·' }
const FINGER_NAME = ['', 'Little', 'Ring', 'Middle', 'Index', 'Thumb']

function KriyaGlyph({ kriya, finger, active }: { kriya: Kriya; finger?: number; active: boolean }) {
  if (kriya === 'clap')
    return (
      <motion.span animate={active ? { scale: [1, 0.82, 1.08, 1], rotate: [0, -6, 0] } : { scale: 1 }} transition={{ duration: 0.28 }} className="grid">
        <Hand size={20} aria-hidden />
      </motion.span>
    )
  if (kriya === 'wave')
    return (
      <motion.span animate={active ? { rotateY: [0, 180], scale: [1, 1.1, 1] } : { rotateY: 180 }} transition={{ duration: 0.3 }} className="grid opacity-80">
        <Hand size={20} strokeDasharray="3 2.4" aria-hidden />
      </motion.span>
    )
  if (kriya === 'finger')
    return (
      <span className="flex h-6 items-end gap-[2px]" aria-hidden>
        {[1, 2, 3, 4].map((f) => (
          <motion.span key={f} animate={{ height: f === finger ? (active ? 24 : 18) : 9, opacity: f === finger ? 1 : 0.35 }} className="w-[3px] rounded-full bg-current" />
        ))}
      </span>
    )
  return <span className="h-1.5 w-1.5 rounded-full bg-current opacity-40" aria-hidden />
}

export function TalaCounter({ initial = 'adi' }: { initial?: string }) {
  const [talaId, setTalaId] = useState(TALAS.some((t) => t.id === initial) ? initial : 'adi')
  const tala: TalaDef = TALAS.find((t) => t.id === talaId) ?? TALAS[0]
  const [bpm, setBpm] = useState(tala.defaultBpm)
  const [running, setRunning] = useState(false)
  const [sound, setSound] = useState(true)
  const [beat, setBeat] = useState(-1)
  const [cycles, setCycles] = useState(0)
  const ref = useRef({ bpm, sound, tala, next: 0, i: 0 })
  ref.current.bpm = bpm
  ref.current.sound = sound
  ref.current.tala = tala

  useEffect(() => {
    setBpm(tala.defaultBpm)
    setBeat(-1)
    setCycles(0)
    ref.current.i = 0
  }, [tala])

  useEffect(() => {
    if (!running) return
    const a = getAudio()
    const now = () => (a ? a.ctx.currentTime : performance.now() / 1000)
    ref.current.next = now() + 0.08
    ref.current.i = 0
    const timeouts: number[] = []
    // look-ahead scheduler: precise audio, UI updates via timeouts
    const tick = () => {
      const r = ref.current
      while (r.next < now() + 0.12) {
        const idx = r.i % r.tala.beats.length
        const b = r.tala.beats[idx]
        const delay = Math.max(0, r.next - now())
        if (r.sound && b.kriya !== 'rest') playClick(b.accent ? 'accent' : b.kriya === 'clap' ? 'beat' : 'soft', delay)
        timeouts.push(
          window.setTimeout(() => {
            setBeat(idx)
            if (idx === 0) setCycles((c) => c + 1)
          }, delay * 1000),
        )
        r.next += 60 / r.bpm
        r.i++
      }
    }
    tick()
    const iv = window.setInterval(tick, 25)
    return () => {
      window.clearInterval(iv)
      timeouts.forEach((t) => window.clearTimeout(t))
    }
  }, [running])

  const info = talasData.find((t) => String(t.id ?? '').toLowerCase() === tala.id || String(t.name ?? '').toLowerCase().startsWith(tala.name.toLowerCase()))
  const cur = beat >= 0 ? tala.beats[beat] : null

  return (
    <div className="card overflow-hidden">
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-b border-line p-3" role="tablist" aria-label="Choose a tala">
        {TALAS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={t.id === talaId} className="chip" onClick={() => (setRunning(false), setTalaId(t.id))}>
            {t.name} <span className="text-faint">{t.aksharas}</span>
          </button>
        ))}
      </div>
      <div className="p-4 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="text-3xl font-medium sm:text-4xl">{tala.name}</h3>
            <p className="mt-1 text-sm text-gold-soft">
              {tala.aksharas} beats · {tala.structure}
            </p>
          </div>
          <div className="text-right" aria-live="off">
            <p className="font-display text-5xl tabular-nums leading-none text-gold">{beat >= 0 ? beat + 1 : '–'}</p>
            <p className="mt-1 text-xs text-faint">{cur ? (cur.kriya === 'finger' ? `${FINGER_NAME[cur.finger ?? 1]} finger` : cur.kriya === 'rest' ? 'silent pulse' : KRIYA_LABEL[cur.kriya]) : `cycle ${cycles}`}</p>
          </div>
        </div>

        <div className="mt-5 flex" role="img" aria-label={`${tala.name}: ${tala.angas}`}>
          {tala.beats.map((b, i) => {
            const active = i === beat
            return (
              <div key={i} className={`flex min-w-0 max-w-20 flex-1 items-stretch ${b.angaStart && i > 0 ? 'ml-1 border-l border-dashed border-line-strong pl-1 sm:ml-3 sm:pl-3' : ''}`}>
                <motion.div
                  animate={active ? { y: -6, scale: 1.06 } : { y: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 600, damping: 20 }}
                  className={`mr-1 flex min-w-0 flex-1 flex-col items-center gap-1.5 rounded-xl border py-2.5 sm:mr-1.5 sm:rounded-2xl sm:py-3.5 ${
                    active
                      ? b.kriya === 'clap' || b.accent
                        ? 'border-gold bg-gradient-to-b from-gold to-saffron text-on-gold shadow-[0_10px_30px_-10px_var(--saffron)]'
                        : 'border-gold bg-[color-mix(in_oklab,var(--gold)_26%,var(--surface))] text-gold-soft'
                      : 'border-line bg-surface-2/50 text-muted'
                  }`}
                >
                  <span className="text-[0.62rem] font-semibold tabular-nums opacity-70">{i + 1}</span>
                  <span className="grid h-7 place-items-center">
                    <KriyaGlyph kriya={b.kriya} finger={b.finger} active={active} />
                  </span>
                  <span className="font-display text-sm italic">{b.syllable}</span>
                </motion.div>
              </div>
            )
          })}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button type="button" className="btn btn-gold min-w-28" onClick={() => setRunning(!running)}>
            {running ? <Pause size={16} fill="currentColor" aria-hidden /> : <Play size={16} fill="currentColor" aria-hidden />}
            {running ? 'Pause' : 'Start'}
          </button>
          <button type="button" className="chip" aria-pressed={sound} onClick={() => setSound(!sound)} aria-label="Click sound">
            {sound ? <Volume2 size={15} aria-hidden /> : <VolumeX size={15} aria-hidden />} Click
          </button>
          <div className="ml-auto flex items-center gap-1">
            <button type="button" className="icon-btn border border-line-strong" onClick={() => setBpm((b) => Math.max(30, b - 4))} aria-label="Slower">
              <Minus size={16} aria-hidden />
            </button>
            <label className="w-20 text-center">
              <span className="block font-display text-xl tabular-nums leading-none">{bpm}</span>
              <span className="text-[0.62rem] uppercase tracking-widest text-faint">per min</span>
              <input type="range" min={30} max={260} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} aria-label="Tempo in beats per minute" className="sr-only" />
            </label>
            <button type="button" className="icon-btn border border-line-strong" onClick={() => setBpm((b) => Math.min(260, b + 4))} aria-label="Faster">
              <Plus size={16} aria-hidden />
            </button>
          </div>
        </div>

        <div className="hairline my-5" />
        <p className="font-display text-lg italic leading-relaxed">{tala.feel}</p>
        <p className="mt-2 text-sm leading-relaxed text-muted">{(info?.description as string) || tala.description}</p>
        {typeof info?.counting === 'string' && <p className="mt-2 text-sm leading-relaxed text-muted"><span className="font-semibold text-text">Counting: </span>{info.counting}</p>}
        <p className="mt-3 text-xs text-faint">
          <span className="font-semibold uppercase tracking-wider">Hear it in</span> · {tala.examples.join(' · ')}
        </p>
      </div>
    </div>
  )
}
