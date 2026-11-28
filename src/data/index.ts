import rawData from './data.json'
import rawTracks from './tracks.json'
import type { Artist, Composer, Concept, JourneyStep, Loose, Piece, Raga, Track } from '../types'

// ───────────────────────── helpers ─────────────────────────

const arr = <T = unknown>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : [])
const str = (v: unknown): string | null => {
  if (v == null) return null
  if (typeof v === 'string') return v.trim() || null
  if (typeof v === 'number') return String(v)
  if (Array.isArray(v)) return v.map((x) => str(x)).filter(Boolean).join(', ') || null
  return null
}
const strArr = (v: unknown): string[] => {
  if (Array.isArray(v))
    return v
      .map((x) => {
        if (typeof x === 'string') return x
        if (x && typeof x === 'object') {
          const o = x as Loose
          const name = str(o.name) ?? str(o.title) ?? str(o.award)
          const year = str(o.year)
          return name ? (year ? `${name} (${year})` : name) : null
        }
        return str(x)
      })
      .filter((x): x is string => !!x)
  const s = str(v)
  return s ? [s] : []
}

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

/** Aggressive phonetic folding so "Thodi" ≈ "Todi", "Reethigowlai" ≈ "Reetigowla", "Sankarabharanam" ≈ "Shankarabharanam". */
export const fold = (s?: string | null) =>
  (s ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\(.*?\)/g, '')
    .replace(/[^a-z0-9]/g, '')
    .replace(/ow|ou/g, 'au')
    .replace(/w/g, 'v')
    .replace(/sh/g, 's')
    .replace(/([tdkgbcpj])h/g, '$1')
    .replace(/z/g, 's')
    .replace(/ee|ii/g, 'i')
    .replace(/oo|uu/g, 'u')
    .replace(/aa/g, 'a')
    .replace(/y/g, 'i')
    .replace(/(.)\1+/g, '$1')
    .replace(/(am|a|ai|i)$/g, '')

const pieces = (v: unknown): Piece[] =>
  arr<unknown>(v)
    .map((p): Piece | null => {
      if (typeof p === 'string') return { title: p }
      if (!p || typeof p !== 'object') return null
      const o = p as Loose
      const title = str(o.title) ?? str(o.name)
      if (!title) return null
      return { title, raga: str(o.raga), composer: str(o.composer), tala: str(o.tala) }
    })
    .filter((p): p is Piece => !!p)

// ───────────────────────── normalise research data ─────────────────────────

const D = (rawData ?? {}) as Loose

export const FAVORITE_ARTIST_HINTS = ['sanjay', 'krishna', 'subbulakshmi']
const FAVORITE_NAMES = ['sanjaysubrahmanyan', 'tmkrishna', 'mssubbulakshmi']
const squash = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '')

export const artists: Artist[] = arr<Loose>(D.artists)
  .filter((a) => a && (a.id || a.name))
  .map((a) => {
    const name = str(a.name) ?? String(a.id)
    return {
      id: str(a.id) ?? slugify(name),
      name,
      era: (str(a.era) ?? 'legend').toLowerCase(),
      type: (str(a.type) ?? 'vocal').toLowerCase(),
      years: str(a.years),
      born_place: str(a.born_place),
      gurus: strArr(a.gurus),
      bani: str(a.bani),
      bio: str(a.bio),
      style: str(a.style),
      awards: strArr(a.awards),
      signature_pieces: pieces(a.signature_pieces),
      start_here: str(a.start_here),
      official_site: str(a.official_site),
      sources: strArr(a.sources),
    }
  })

export const isFavoriteArtist = (a: Artist) => FAVORITE_NAMES.includes(squash(a.name)) || FAVORITE_NAMES.includes(squash(a.id))

const favRank = (a: Artist) => {
  const i = FAVORITE_NAMES.findIndex((f) => f === squash(a.name) || f === squash(a.id))
  return i === -1 ? 99 : i
}
export const artistsSorted: Artist[] = artists
  .map((a, i) => ({ a, i }))
  .sort((x, y) => favRank(x.a) - favRank(y.a) || x.i - y.i)
  .map((x) => x.a)

export const ragas: Raga[] = arr<Loose>(D.ragas)
  .filter((r) => r && (r.id || r.name))
  .map((r) => {
    const name = str(r.name) ?? String(r.id)
    const type = (str(r.type) ?? 'janya').toLowerCase()
    const mk = r.melakarta_number
    const mkNum = typeof mk === 'number' ? mk : typeof mk === 'string' && /^\d+$/.test(mk.trim()) ? Number(mk) : null
    const parent =
      str(r.parent_melakarta) ??
      str(r.parent) ??
      (typeof mk === 'string' && !/^\d+$/.test(mk.trim()) ? mk : null) ??
      (mk && typeof mk === 'object' ? str((mk as Loose).name) : null)
    return {
      id: str(r.id) ?? slugify(name),
      name,
      type,
      melakarta_number: mkNum,
      parent_melakarta: parent,
      arohanam: str(r.arohanam),
      avarohanam: str(r.avarohanam),
      mood: str(r.mood),
      time: str(r.time),
      description: str(r.description),
      famous_kritis: pieces(r.famous_kritis),
      sources: strArr(r.sources),
    }
  })

export const composers: Composer[] = arr<Loose>(D.composers)
  .filter((c) => c && (c.id || c.name))
  .map((c) => {
    const name = str(c.name) ?? String(c.id)
    return {
      id: str(c.id) ?? slugify(name),
      name,
      years: str(c.years),
      language: str(c.language),
      mudra: str(c.mudra),
      place: str(c.place),
      bio: str(c.bio),
      famous_works: pieces(c.famous_works),
      sources: strArr(c.sources),
    }
  })

export const concepts: Concept[] = arr<Loose>(D.concepts)
  .filter((c) => c && (c.term || c.id))
  .map((c) => ({
    id: str(c.id) ?? slugify(str(c.term) ?? ''),
    term: str(c.term) ?? String(c.id),
    short: str(c.short),
    long: str(c.long),
    category: str(c.category),
  }))
  .sort((a, b) => a.term.localeCompare(b.term))

export const journey: JourneyStep[] = arr<Loose>(D.journey).map((j, i) => ({
  week: typeof j.week === 'number' ? j.week : Number(j.week) || i + 1,
  title: str(j.title) ?? `Step ${i + 1}`,
  goal: str(j.goal),
  ragas: strArr(j.ragas),
  listening: arr<Loose>(j.listening)
    .map((l) => ({
      title: str(l.title) ?? '',
      raga: str(l.raga),
      composer: str(l.composer),
      artist: str(l.artist),
      why: str(l.why),
    }))
    .filter((l) => l.title),
  notes: str(j.notes),
}))

export const talasData: Loose[] = arr<Loose>(D.talas)
export const concertParts: Loose[] = arr<Loose>(D.concert_parts)
export const instruments: Loose[] = arr<Loose>(D.instruments).filter((i) => i && typeof i === 'object' && (i.name || i.id))
export const listeningHabits: Loose[] = arr<Loose>(D.listening_habits).filter((x) => x && typeof x === 'object')
export const reading: Loose[] = arr<Loose>(D.reading).filter((x) => x && typeof x === 'object')
export const listeningResources: Loose[] = arr<Loose>(D.listening_resources).filter((x) => x && typeof x === 'object')
export const season: Loose = D.season && typeof D.season === 'object' ? (D.season as Loose) : {}
export const hasData = artists.length > 0 || ragas.length > 0

// ───────────────────────── tracks ─────────────────────────

export const tracks: Track[] = arr<Loose>(rawTracks)
  .filter((t) => t && typeof t.id === 'string' && /^[\w-]{11}$/.test(t.id as string))
  .map((t) => ({
    id: t.id as string,
    title: str(t.title) ?? 'Untitled',
    artist_ids: strArr(t.artist_ids),
    raga_id: str(t.raga_id),
    composer_id: str(t.composer_id),
    tala: str(t.tala),
    type: str(t.type),
    channel: str(t.channel),
    duration: typeof t.duration === 'number' ? t.duration : null,
    journey: strArr(t.journey),
  }))

export const trackById = new Map(tracks.map((t) => [t.id, t]))
export const artistById = new Map(artists.map((a) => [a.id, a]))
export const ragaById = new Map(ragas.map((r) => [r.id, r]))
export const composerById = new Map(composers.map((c) => [c.id, c]))

const ragaByFold = new Map<string, Raga>()
for (const r of ragas) {
  ragaByFold.set(fold(r.name), r)
  ragaByFold.set(fold(r.id), r)
}
const RAGA_ALIASES: Record<string, string> = {
  hanumatodi: 'todi',
  mechakalyani: 'kalyani',
  dheerasankarabharanam: 'shankarabharanam',
  dhirasankarabharanam: 'shankarabharanam',
  kamavardhini: 'pantuvarali',
  kamavardhani: 'pantuvarali',
  nattai: 'nata',
  kaanada: 'kanada',
  goula: 'gaula',
  ahiri: 'ahiri',
}
export function findRaga(name?: string | null): Raga | undefined {
  if (!name) return undefined
  const direct = ragaById.get(name) ?? ragaByFold.get(fold(name))
  if (direct) return direct
  const alias = RAGA_ALIASES[name.toLowerCase().replace(/[^a-z]/g, '')]
  if (alias) return ragaById.get(alias) ?? ragaByFold.get(fold(alias))
  return undefined
}

const composerByFold = new Map<string, Composer>()
for (const c of composers) {
  composerByFold.set(fold(c.name), c)
  composerByFold.set(fold(c.id), c)
}
export function findComposer(name?: string | null): Composer | undefined {
  if (!name) return undefined
  const f = fold(name)
  if (!f) return undefined
  const direct = composerById.get(name) ?? composerByFold.get(f)
  if (direct) return direct
  for (const c of composers) {
    const cf = fold(c.name)
    if (cf.length > 5 && (f.includes(cf) || cf.includes(f))) return c
  }
  return undefined
}

const artistByFold = new Map<string, Artist>()
for (const a of artists) {
  artistByFold.set(fold(a.name), a)
  artistByFold.set(fold(a.id), a)
}
export function findArtist(name?: string | null): Artist | undefined {
  if (!name) return undefined
  const f = fold(name)
  if (!f) return undefined
  const direct = artistById.get(name) ?? artistByFold.get(f)
  if (direct) return direct
  for (const a of artists) {
    const af = fold(a.name)
    if (af.length > 6 && f.length > 6 && (f.includes(af) || af.includes(f))) return a
  }
  return undefined
}

const titleCase = (id: string) =>
  id
    .split('-')
    .map((w) => (w.length <= 2 ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)))
    .join(' ')

const RAGA_DISPLAY: Record<string, string> = {
  ragamalika: 'Ragamalika',
  yamunakalyani: 'Yamuna Kalyani',
  shuddhadhanyasi: 'Suddha Dhanyasi',
  brindavanasaranga: 'Brindavana Saranga',
  purvikalyani: 'Purvi Kalyani',
  shubhapantuvarali: 'Subhapantuvarali',
  kedaragowla: 'Kedaragowla',
  navarasakannada: 'Navarasa Kannada',
  kapinarayani: 'Kapi Narayani',
  hamirkalyani: 'Hamir Kalyani',
  ahirbhairav: 'Ahir Bhairav',
  mohanakalyani: 'Mohana Kalyani',
  gowdamalhar: 'Gowda Malhar',
  gambhiranata: 'Gambhira Nata',
  dwijavanthi: 'Dwijavanti',
  vagadeeshwari: 'Vagadheeswari',
  kadanakuthuhalam: 'Kadanakutuhalam',
  kalyanavasantham: 'Kalyana Vasantam',
  karnatakadevagandhari: 'Karnataka Devagandhari',
}
export const artistName = (id: string) => artistById.get(id)?.name ?? titleCase(id)
export const ragaName = (id?: string | null) => (id ? (findRaga(id)?.name ?? RAGA_DISPLAY[id] ?? titleCase(id)) : null)
export const composerName = (id?: string | null) => (id ? (findComposer(id)?.name ?? artistById.get(id)?.name ?? (id === 'gnb' ? 'G. N. Balasubramaniam' : titleCase(id))) : null)
export const trackArtists = (t: Track) => (t.artist_ids.length ? t.artist_ids.map(artistName).join(', ') : (t.channel ?? 'Various artists'))

function index<K extends string>(keyer: (t: Track) => (K | null | undefined)[]): Map<string, Track[]> {
  const m = new Map<string, Track[]>()
  for (const t of tracks)
    for (const k of keyer(t)) {
      if (!k) continue
      const list = m.get(k)
      if (list) list.push(t)
      else m.set(k, [t])
    }
  return m
}
const byArtist = index((t) => t.artist_ids)
const byRaga = index((t) => [t.raga_id ? (findRaga(t.raga_id)?.id ?? t.raga_id) : null])
const byComposer = index((t) => [t.composer_id ? (findComposer(t.composer_id)?.id ?? t.composer_id) : null])

/** Ragas that have recordings in the library but no research notes: given light-weight pages. */
export const moreRagas: Raga[] = [...byRaga.keys()]
  .filter((id) => !ragaById.has(id) && id !== 'ragamalika')
  .map((id) => ({ id, name: RAGA_DISPLAY[id] ?? titleCase(id), type: 'other', famous_kritis: [], sources: [] }) as Raga)
  .sort((a, b) => a.name.localeCompare(b.name))
for (const r of moreRagas) ragaById.set(r.id, r)

export const tracksByArtist = (id: string): Track[] => byArtist.get(id) ?? []
export const tracksByRaga = (id: string): Track[] => byRaga.get(id) ?? []
export const tracksByComposer = (id: string): Track[] => byComposer.get(id) ?? []

/** Tracks for a journey step: explicit tags first (`journey: ["w1"]`), in tagged order. */
export function tracksForJourneyStep(week: number): Track[] {
  const key = `w${week}`
  return tracks
    .filter((t) => t.journey?.some((j) => j === key || j.startsWith(key + ':')))
    .sort((a, b) => journeyOrder(a, key) - journeyOrder(b, key))
}
const journeyOrder = (t: Track, key: string) => {
  const tag = t.journey?.find((j) => j.startsWith(key + ':'))
  return tag ? Number(tag.split(':')[1]) || 0 : 0
}
export function trackForJourneyItem(week: number, idx: number): Track | undefined {
  const tag = `w${week}:${idx}`
  return tracks.find((t) => t.journey?.includes(tag))
}

/** Find a recording of a named piece (fuzzy title match), optionally preferring an artist. */
export function findTrackForPiece(title: string, opts: { artistId?: string; ragaId?: string } = {}): Track | undefined {
  const f = fold(title)
  if (f.length < 4) return undefined
  const head = f.slice(0, Math.min(f.length, 9))
  let best: Track | undefined
  let bestScore = 0
  for (const t of tracks) {
    if (t.type === 'concert') continue
    const tf = fold(t.title)
    let score = 0
    if (tf.includes(f) || f.includes(tf)) score = 3
    else if (tf.includes(head)) score = 2
    if (!score) continue
    if (opts.artistId && t.artist_ids.includes(opts.artistId)) score += 2
    if (opts.ragaId && t.raga_id === opts.ragaId) score += 1
    if (score > bestScore) {
      best = t
      bestScore = score
    }
  }
  return best
}

export const thumb = (id: string, q: 'mq' | 'hq' | 'sd' = 'mq') => `https://i.ytimg.com/vi/${id}/${q}default.jpg`

export function formatDuration(sec?: number | null): string {
  if (!sec || !isFinite(sec)) return ''
  const s = Math.round(sec)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}

export const INSTRUMENT_LABEL: Record<string, string> = {
  vocal: 'Vocal',
  violin: 'Violin',
  mridangam: 'Mridangam',
  veena: 'Veena',
  flute: 'Flute',
  mandolin: 'Mandolin',
  nadaswaram: 'Nadaswaram',
  ghatam: 'Ghatam',
  saxophone: 'Saxophone',
  chitravina: 'Chitravina',
  kanjira: 'Kanjira',
}
export const typeLabel = (t: string) => INSTRUMENT_LABEL[t] ?? t.charAt(0).toUpperCase() + t.slice(1)

export function ragaOfTheDay(date = new Date()): Raga | undefined {
  const pool = ragas.filter((r) => tracksByRaga(r.id).length > 0)
  const list = pool.length ? pool : ragas
  if (!list.length) return undefined
  const day = Math.floor((date.getTime() - date.getTimezoneOffset() * 60000) / 86400000)
  return list[day % list.length]
}

export const sourceHost = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}
