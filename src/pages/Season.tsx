import { CalendarDays } from 'lucide-react'
import { season } from '../data'
import { Kolam, KolamTexture } from '../components/Motifs'
import { humanize, Rich } from '../components/Rich'
import { EmptyState, Page, Sources } from '../components/ui'

const LEAD_KEYS = ['overview', 'summary', 'intro', 'introduction', 'description', 'what', 'about']
const SKIP = new Set(['sources', 'id', 'title', 'name', 'tagline', 'subtitle'])

export default function SeasonPage() {
  const s = season
  const keys = Object.keys(s)
  const str = (k: string) => (typeof s[k] === 'string' ? (s[k] as string) : null)
  const leadKey = LEAD_KEYS.find((k) => str(k))
  const sections = keys.filter((k) => !SKIP.has(k) && k !== leadKey && s[k] != null && s[k] !== '')
  const sources = Array.isArray(s.sources) ? (s.sources as unknown[]).filter((x): x is string => typeof x === 'string') : []
  const dec = new Date().getMonth() === 11
  const nov = new Date().getMonth() === 10

  return (
    <Page className="max-w-4xl">
      <section className="relative overflow-hidden rounded-[2rem] border border-line bg-gradient-to-br from-[#4a1226] via-[#2a1340] to-[#161233] px-5 py-9 text-[#f3ecdf] sm:px-10 sm:py-14">
        <KolamTexture className="text-[#e3b563]" opacity={0.12} />
        <Kolam className="pointer-events-none absolute -bottom-24 -right-20 h-80 w-80 text-[#e3b563]/25" strokeWidth={0.8} />
        <div className="relative max-w-2xl">
          <p className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-[#e3b563]">Margazhi in Madras{dec ? ' · happening now' : nov ? ' · beginning soon' : ''}</p>
          <h1 className="mt-3 text-[2.5rem] font-medium leading-[1.03] sm:text-6xl">{str('title') ?? str('name') ?? 'The December Season'}</h1>
          <p className="mt-4 text-[0.97rem] leading-relaxed text-[#cfc6dd] sm:text-lg">
            {str('tagline') ?? str('subtitle') ?? 'For a few weeks each winter, Chennai becomes the largest classical music festival on earth — thousands of concerts, dozens of sabhas, and filter coffee in every canteen.'}
          </p>
        </div>
      </section>

      {keys.length === 0 ? (
        <div className="mt-8">
          <EmptyState icon={<CalendarDays size={28} />} title="Season notes are on their way">The research library has not been loaded yet.</EmptyState>
        </div>
      ) : (
        <div className="mt-8 space-y-10">
          {leadKey && (
            <div className="font-display text-xl leading-relaxed sm:text-[1.4rem]">
              <Rich value={s[leadKey]} />
            </div>
          )}
          {sections.map((k) => (
            <section key={k}>
              <h2 className="mb-3 text-2xl font-medium sm:text-[1.7rem]">{humanize(k)}</h2>
              <Rich value={s[k]} />
            </section>
          ))}
        </div>
      )}
      <Sources urls={sources} />
    </Page>
  )
}
