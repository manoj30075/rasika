import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowUpRight, Smartphone, Tablet, Tv } from 'lucide-react'
import { Kolam, KolamTexture } from '../components/Motifs'
import { Page } from '../components/ui'
import { trackJoinClick } from '../lib/analytics'
import { isKhamasPlacement, khamasJoinUrl, recordEngagedPath, type KhamasPlacement } from '../lib/khamas'

const FEATURES = [
  { t: 'Radio by raga and mood', b: 'Stations like Evening, Kalyani or Morning play a hand-picked order of recordings, so you can just press play.' },
  { t: 'Raga of the day', b: 'Meet one raga each morning: its mood, its scale over a tanpura drone, and recordings to hear it in.' },
  { t: 'A tala counter', b: 'Clap, count and wave along with an animated tala counter, big enough for the TV.' },
  { t: 'Synced lyrics and meanings', b: 'Follow the words as they are sung, with what they mean, on iPhone and iPad.' },
  { t: 'An 8-step Listening Journey', b: 'From bright five-note ragas to following a whole concert, one step at a time.' },
  { t: 'Concerts in the app', b: 'On iPhone and iPad, full concerts play in Khamas through YouTube’s official embedded player, with section skipping. On Apple TV, a tap opens the YouTube app.' },
]

const SHOTS: { src: string; alt: string; w: number; h: number; caption: string; wide?: boolean }[] = [
  {
    src: 'khamas/iphone-radio.webp',
    alt: 'Khamas Radio on iPhone: an Evening station card with Kalyani, Kambhoji and Todi, and the next recordings in the queue.',
    w: 600,
    h: 1304,
    caption: 'Radio on iPhone',
  },
  {
    src: 'khamas/iphone-lyrics.webp',
    alt: 'Now playing on iPhone, with the lyric line and its meaning over a painted dawn sky.',
    w: 600,
    h: 1304,
    caption: 'Synced lyrics',
  },
  {
    src: 'khamas/ipad-radio.webp',
    alt: 'Khamas Radio on iPad, with a station card and a list of recordings.',
    w: 900,
    h: 1200,
    caption: 'Radio on iPad',
  },
  {
    src: 'khamas/ipad-lyrics.webp',
    alt: 'Lyrics and meaning on iPad, in landscape, beside the now-playing view.',
    w: 1400,
    h: 1050,
    caption: 'Lyrics on iPad',
    wide: true,
  },
  {
    src: 'khamas/tv-now-playing.webp',
    alt: 'Khamas on Apple TV, with section chips, lyrics and a tala counter.',
    w: 1600,
    h: 900,
    caption: 'On Apple TV',
    wide: true,
  },
]

function asset(path: string) {
  const base = import.meta.env.BASE_URL || '/'
  return `${base}${path}`.replace(/([^:]\/)\/+/g, '$1')
}

export default function KhamasPage() {
  const [params] = useSearchParams()
  const from = params.get('from')
  const placement: KhamasPlacement = isKhamasPlacement(from) ? from : 'apppage'
  const join = khamasJoinUrl(placement)

  useEffect(() => {
    recordEngagedPath('/khamas')
    const previous = document.title
    document.title = 'Khamas app — Rasika'
    return () => {
      document.title = previous
    }
  }, [])

  return (
    <Page>
      <section className="relative overflow-hidden rounded-[2rem] border border-line bg-gradient-to-br from-[#241a52] via-[#191338] to-[#3a1630] px-5 pb-8 pt-7 text-[#f3ecdf] sm:px-10 sm:pb-12 sm:pt-14">
        <KolamTexture className="text-[#e3b563]" opacity={0.13} />
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 text-[#e3b563]/25 sm:-right-16 sm:-top-20 sm:h-[24rem] sm:w-[24rem]" aria-hidden>
          <Kolam className="h-full w-full" strokeWidth={0.7} />
        </div>
        <div className="relative max-w-2xl">
          <p className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-[#e3b563]">Free beta · iPhone · iPad · Apple TV</p>
          <h1 className="mt-2.5 text-[2.3rem] font-medium leading-[1.03] sm:text-6xl">
            Khamas, the app
          </h1>
          <p className="mt-3 max-w-xl text-[0.92rem] leading-relaxed text-[#cfc6dd] sm:mt-4 sm:text-lg">
            The same Carnatic listening room, made for your Apple devices. Radio by raga and mood, a raga of the day, a tala counter, synced lyrics, and a hand-picked guide to 647 recordings.
          </p>
          <div className="mt-5 flex flex-wrap gap-3 text-[#e3b563] sm:mt-6">
            <span className="inline-flex items-center gap-1.5 text-sm font-medium">
              <Smartphone size={16} aria-hidden /> iPhone
            </span>
            <span className="inline-flex items-center gap-1.5 text-sm font-medium">
              <Tablet size={16} aria-hidden /> iPad
            </span>
            <span className="inline-flex items-center gap-1.5 text-sm font-medium">
              <Tv size={16} aria-hidden /> Apple TV
            </span>
          </div>
        </div>
      </section>

      <h2 className="mb-3 mt-10 text-2xl font-medium sm:text-[1.7rem]">Inside the app</h2>
      <div className="no-scrollbar -mx-4 flex snap-x items-end gap-4 overflow-x-auto px-4 pb-3 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        {SHOTS.map((s) => (
          <figure key={s.src} className="w-[13.5rem] shrink-0 snap-start sm:w-[16rem]">
            <div className={`overflow-hidden rounded-2xl border border-line bg-surface-2 ${s.wide ? 'aspect-[16/10]' : 'aspect-[9/16]'}`}>
              <img src={asset(s.src)} alt={s.alt} width={s.w} height={s.h} className="h-full w-full object-cover object-top" loading="lazy" decoding="async" />
            </div>
            <figcaption className="mt-2 text-sm text-muted">{s.caption}</figcaption>
          </figure>
        ))}
      </div>

      <h2 className="mb-3 mt-10 text-2xl font-medium sm:text-[1.7rem]">What it does</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {FEATURES.map((f) => (
          <div key={f.t} className="card p-5">
            <h3 className="font-medium">{f.t}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{f.b}</p>
          </div>
        ))}
      </div>

      <section className="relative mt-10 overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-[color-mix(in_oklab,var(--gold)_12%,var(--surface))] to-[color-mix(in_oklab,var(--kumkum)_10%,var(--surface))] p-5 sm:p-8" aria-labelledby="khamas-signup-title">
        <KolamTexture className="text-gold" opacity={0.08} />
        <div className="relative">
          <p className="eyebrow">Free while we test it</p>
          <h2 id="khamas-signup-title" className="mt-1 font-display text-2xl leading-tight sm:text-3xl">
            Get Khamas free in beta
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted sm:text-[0.95rem]">
            Sign up and we’ll send a free Apple TestFlight invitation for iPhone, iPad and Apple TV. Try it, and tell us what you think.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <a
              href={join}
              className="btn btn-gold"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackJoinClick('/khamas')}
            >
              Get the Khamas app
              <ArrowUpRight size={16} aria-hidden />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
            <a
              href={khamasJoinUrl(placement, 'subscribe')}
              className="btn btn-ghost"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackJoinClick('/khamas-subscribe')}
            >
              Subscribe
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>
        </div>
      </section>
    </Page>
  )
}
