/** Carnatic music theory helpers: swaras, scales, the 72-melakarta scheme. */

export const SWARA_SEMITONES: Record<string, number> = {
  S: 0,
  R1: 1, R2: 2, R3: 3,
  G1: 2, G2: 3, G3: 4,
  M1: 5, M2: 6,
  P: 7,
  D1: 8, D2: 9, D3: 10,
  N1: 9, N2: 10, N3: 11,
}

/** 5-limit just-intonation ratios for the 12 swarasthanas (approximate; gamakas are what really define a raga). */
export const JI_RATIOS = [1, 16 / 15, 9 / 8, 6 / 5, 5 / 4, 4 / 3, 45 / 32, 3 / 2, 8 / 5, 5 / 3, 9 / 5, 15 / 8]

export const SWARA_FULL: Record<string, string> = {
  S: 'Shadjam',
  R1: 'Shuddha Rishabham', R2: 'Chatusruti Rishabham', R3: 'Shatsruti Rishabham',
  G1: 'Shuddha Gandharam', G2: 'Sadharana Gandharam', G3: 'Antara Gandharam',
  M1: 'Shuddha Madhyamam', M2: 'Prati Madhyamam',
  P: 'Panchamam',
  D1: 'Shuddha Dhaivatam', D2: 'Chatusruti Dhaivatam', D3: 'Shatsruti Dhaivatam',
  N1: 'Shuddha Nishadam', N2: 'Kaisiki Nishadam', N3: 'Kakali Nishadam',
}

export const SOLFA: Record<string, string> = { S: 'Sa', R: 'Ri', G: 'Ga', M: 'Ma', P: 'Pa', D: 'Dha', N: 'Ni' }

export interface SwaraToken {
  raw: string
  /** canonical swara, e.g. "R2" (or bare letter if the source omitted the variety) */
  swara: string
  letter: string
  variant: string
  octave: -1 | 0 | 1
  semitone: number | null
}

/** Parse a scale string such as "S R2 G3 P D2 S'" into tokens. Tolerant of commas, dots, unicode dots and lower-case. */
export function parseScale(scale?: string | null): SwaraToken[] {
  if (!scale || typeof scale !== 'string') return []
  const cleaned = scale
    .replace(/[–—-]/g, ' ')
    .replace(/[|,;]/g, ' ')
    .replace(/Ṡ/g, "S'")
    .replace(/[’`ʼ]/g, "'")
  const out: SwaraToken[] = []
  for (const part of cleaned.split(/\s+/)) {
    if (!part) continue
    const m = /^([.,])?([SRGMPDNsrgmpdn])([123])?(['.]+)?$/.exec(part.replace(/₁/g, '1').replace(/₂/g, '2').replace(/₃/g, '3'))
    if (!m) continue
    const letter = m[2].toUpperCase()
    const variant = letter === 'S' || letter === 'P' ? '' : m[3] ?? ''
    const suffix = m[4] ?? ''
    const octave: -1 | 0 | 1 = suffix.includes("'") ? 1 : m[1] || suffix.includes('.') ? -1 : 0
    const swara = letter + variant
    const semitone = swara in SWARA_SEMITONES ? SWARA_SEMITONES[swara] : null
    out.push({ raw: part, swara, letter, variant, octave, semitone })
  }
  // If the scale ends on a plain "S" after ascending (source forgot the octave mark), treat as upper Sa.
  if (out.length > 2) {
    const last = out[out.length - 1]
    const prev = out[out.length - 2]
    if (last.letter === 'S' && last.octave === 0 && prev.semitone != null && prev.semitone >= 7 && out[0].letter === 'S') {
      last.octave = 1
    }
    const first = out[0]
    if (first.letter === 'S' && first.octave === 0 && out[1].semitone != null && out[1].semitone >= 7 && out[out.length - 1].letter === 'S' && out[out.length - 1].octave === 0 && out.length > 3) {
      // descending scale that starts on upper Sa without a mark
      const mid = out.slice(1, -1).every((t) => t.octave === 0)
      if (mid && last !== first) first.octave = 1
    }
  }
  return out
}

export function swaraFrequency(t: SwaraToken, sa: number): number | null {
  if (t.semitone == null) return null
  return sa * JI_RATIOS[t.semitone % 12] * Math.pow(2, t.octave)
}

export const SA_PITCHES: { label: string; kattai: string; freq: number }[] = [
  { label: 'C', kattai: '1', freq: 130.81 },
  { label: 'C♯', kattai: '1½', freq: 138.59 },
  { label: 'D', kattai: '2', freq: 146.83 },
  { label: 'D♯', kattai: '2½', freq: 155.56 },
  { label: 'E', kattai: '3', freq: 164.81 },
  { label: 'F', kattai: '4', freq: 174.61 },
  { label: 'F♯', kattai: '4½', freq: 185.0 },
  { label: 'G', kattai: '5', freq: 196.0 },
  { label: 'G♯', kattai: '5½', freq: 207.65 },
  { label: 'A', kattai: '6', freq: 220.0 },
  { label: 'A♯', kattai: '6½', freq: 233.08 },
  { label: 'B', kattai: '7', freq: 246.94 },
]

// ───────────────────────── Melakarta scheme ─────────────────────────

export const MELAKARTA_NAMES = [
  'Kanakangi', 'Ratnangi', 'Ganamurti', 'Vanaspati', 'Manavati', 'Tanarupi',
  'Senavati', 'Hanumatodi', 'Dhenuka', 'Natakapriya', 'Kokilapriya', 'Rupavati',
  'Gayakapriya', 'Vakulabharanam', 'Mayamalavagowla', 'Chakravakam', 'Suryakantam', 'Hatakambari',
  'Jhankaradhwani', 'Natabhairavi', 'Keeravani', 'Kharaharapriya', 'Gourimanohari', 'Varunapriya',
  'Mararanjani', 'Charukesi', 'Sarasangi', 'Harikambhoji', 'Dheerasankarabharanam', 'Naganandini',
  'Yagapriya', 'Ragavardhini', 'Gangeyabhushani', 'Vagadheeswari', 'Shulini', 'Chalanata',
  'Salagam', 'Jalarnavam', 'Jhalavarali', 'Navaneetam', 'Pavani', 'Raghupriya',
  'Gavambodhi', 'Bhavapriya', 'Shubhapantuvarali', 'Shadvidhamargini', 'Suvarnangi', 'Divyamani',
  'Dhavalambari', 'Namanarayani', 'Kamavardhini', 'Ramapriya', 'Gamanashrama', 'Vishwambari',
  'Shamalangi', 'Shanmukhapriya', 'Simhendramadhyamam', 'Hemavati', 'Dharmavati', 'Neetimati',
  'Kantamani', 'Rishabhapriya', 'Latangi', 'Vachaspati', 'Mechakalyani', 'Chitrambari',
  'Sucharitra', 'Jyotiswarupini', 'Dhatuvardhani', 'Nasikabhushani', 'Kosalam', 'Rasikapriya',
]

/** Popular concert names where they differ from the formal katapayadi name. */
export const MELAKARTA_POPULAR: Record<number, string> = {
  8: 'Todi',
  29: 'Shankarabharanam',
  45: 'Subhapantuvarali',
  51: 'Pantuvarali',
  65: 'Kalyani',
}

export const CHAKRAS = [
  { name: 'Indu', meaning: 'the moon — one' },
  { name: 'Netra', meaning: 'eyes — two' },
  { name: 'Agni', meaning: 'the sacred fires — three' },
  { name: 'Veda', meaning: 'the Vedas — four' },
  { name: 'Bana', meaning: 'the arrows of Manmatha — five' },
  { name: 'Ritu', meaning: 'the seasons — six' },
  { name: 'Rishi', meaning: 'the sages — seven' },
  { name: 'Vasu', meaning: 'the Vasus — eight' },
  { name: 'Brahma', meaning: 'the Brahmas — nine' },
  { name: 'Disi', meaning: 'the directions — ten' },
  { name: 'Rudra', meaning: 'the Rudras — eleven' },
  { name: 'Aditya', meaning: 'the Adityas — twelve' },
]

const RG: [string, string][] = [['R1', 'G1'], ['R1', 'G2'], ['R1', 'G3'], ['R2', 'G2'], ['R2', 'G3'], ['R3', 'G3']]
const DN: [string, string][] = [['D1', 'N1'], ['D1', 'N2'], ['D1', 'N3'], ['D2', 'N2'], ['D2', 'N3'], ['D3', 'N3']]

export interface Melakarta {
  number: number
  name: string
  popular?: string
  chakra: number // 0..11
  chakraName: string
  indexInChakra: number // 0..5
  madhyama: 'M1' | 'M2'
  swaras: string[] // S R G M P D N
  arohanam: string
  avarohanam: string
  isVivadi: boolean
}

/** Build melakarta #n (1..72) purely from Venkatamakhin/Govindacharya's rules. */
export function melakarta(n: number): Melakarta {
  const k = (n - 1) % 36
  const madhyama = n <= 36 ? 'M1' : 'M2'
  const [r, g] = RG[Math.floor(k / 6)]
  const [d, ni] = DN[k % 6]
  const swaras = ['S', r, g, madhyama, 'P', d, ni]
  const chakra = Math.floor((n - 1) / 6)
  return {
    number: n,
    name: MELAKARTA_NAMES[n - 1],
    popular: MELAKARTA_POPULAR[n],
    chakra,
    chakraName: CHAKRAS[chakra].name,
    indexInChakra: (n - 1) % 6,
    madhyama,
    swaras,
    arohanam: [...swaras, "S'"].join(' '),
    avarohanam: ["S'", ...swaras.slice().reverse()].join(' '),
    isVivadi: (r === 'R1' && g === 'G1') || (r === 'R3' && g === 'G3') || (d === 'D1' && ni === 'N1') || (d === 'D3' && ni === 'N3'),
  }
}

export const ALL_MELAKARTAS: Melakarta[] = Array.from({ length: 72 }, (_, i) => melakarta(i + 1))

/** Katapayadi sankhya: the first two syllables of a melakarta name encode its number (reversed). */
export const KATAPAYADI_EXAMPLES: { name: string; syllables: string; digits: string; number: number }[] = [
  { name: 'Mechakalyani', syllables: 'Me · cha', digits: '5 · 6 → 65', number: 65 },
  { name: 'Dheerasankarabharanam', syllables: 'Dhee · ra', digits: '9 · 2 → 29', number: 29 },
  { name: 'Hanumatodi', syllables: 'Ha · nu', digits: '8 · 0 → 08', number: 8 },
  { name: 'Mayamalavagowla', syllables: 'Ma · ya', digits: '5 · 1 → 15', number: 15 },
  { name: 'Kharaharapriya', syllables: 'Kha · ra', digits: '2 · 2 → 22', number: 22 },
]

// ───────────────────────── Talas ─────────────────────────

export type Kriya = 'clap' | 'wave' | 'finger' | 'rest'

export interface TalaBeat {
  kriya: Kriya
  /** finger number for laghu counts: 1 = little finger */
  finger?: number
  syllable: string
  /** true if this beat starts an anga (section) */
  angaStart?: boolean
  accent?: boolean
}

export interface TalaDef {
  id: string
  name: string
  aksharas: number
  structure: string
  angas: string
  feel: string
  description: string
  examples: string[]
  defaultBpm: number
  beats: TalaBeat[]
}

export const TALAS: TalaDef[] = [
  {
    id: 'adi',
    name: 'Adi',
    aksharas: 8,
    structure: '4 + 2 + 2',
    angas: 'Laghu (clap + 3 finger counts) · Drutam (clap, wave) · Drutam (clap, wave)',
    feel: 'The home tala of Carnatic music — steady, spacious, endlessly divisible.',
    description:
      'Formally Chatusra-jati Triputa tala. One clap and three finger counts (little, ring, middle), then two clap-and-wave pairs. The great majority of kritis and almost every ragam-tanam-pallavi you first meet are in Adi.',
    examples: ['Vatapi Ganapatim (Hamsadhwani)', 'Endaro Mahanubhavulu (Sri)', 'Nagumomu (Abheri)'],
    defaultBpm: 76,
    beats: [
      { kriya: 'clap', syllable: 'ta', angaStart: true, accent: true },
      { kriya: 'finger', finger: 1, syllable: 'ka' },
      { kriya: 'finger', finger: 2, syllable: 'di' },
      { kriya: 'finger', finger: 3, syllable: 'mi' },
      { kriya: 'clap', syllable: 'ta', angaStart: true },
      { kriya: 'wave', syllable: 'ka' },
      { kriya: 'clap', syllable: 'ju', angaStart: true },
      { kriya: 'wave', syllable: 'nu' },
    ],
  },
  {
    id: 'rupakam',
    name: 'Rupakam',
    aksharas: 6,
    structure: '2 + 4',
    angas: 'Drutam (clap, wave) · Laghu (clap + 3 finger counts)',
    feel: 'A lilting, waltz-like gait. On stage it is usually kept as a quick three: clap, clap, wave.',
    description:
      'Chatusra-jati Rupaka tala: a drutam followed by a four-count laghu, six aksharas in all. In concerts you will mostly see the short-hand of two claps and a wave, each standing for two counts.',
    examples: ['Sujana Jeevana (Khamas)', 'Sogasuga Mridanga Talamu (Sriranjani)', 'Sri Subrahmanyaya Namaste (Kambhoji)'],
    defaultBpm: 88,
    beats: [
      { kriya: 'clap', syllable: 'ta', angaStart: true, accent: true },
      { kriya: 'wave', syllable: 'ka' },
      { kriya: 'clap', syllable: 'ta', angaStart: true },
      { kriya: 'finger', finger: 1, syllable: 'ka' },
      { kriya: 'finger', finger: 2, syllable: 'di' },
      { kriya: 'finger', finger: 3, syllable: 'mi' },
    ],
  },
  {
    id: 'misra-chapu',
    name: 'Misra Chapu',
    aksharas: 7,
    structure: '3 + 2 + 2',
    angas: 'Ta-ki-ta · Ta-ka · Di-mi — two soft beats, then two firm claps',
    feel: 'A limping, swaying seven that gives padams and Syama Sastri kritis their gravity.',
    description:
      'A chapu tala has no finger counts — only beats. Misra Chapu groups seven quick pulses as 3 + 2 + 2: the hand marks the first two pulses lightly (often with the palm turned), then claps on the fourth and sixth.',
    examples: ['Marivere Gati (Anandabhairavi)', 'Nidhi Chala Sukhama (Kalyani)', 'Janani Ninnuvina (Reetigowla)'],
    defaultBpm: 168,
    beats: [
      { kriya: 'wave', syllable: 'ta', angaStart: true, accent: true },
      { kriya: 'wave', syllable: 'ki' },
      { kriya: 'rest', syllable: 'ta' },
      { kriya: 'clap', syllable: 'ta', angaStart: true },
      { kriya: 'rest', syllable: 'ka' },
      { kriya: 'clap', syllable: 'di', angaStart: true },
      { kriya: 'rest', syllable: 'mi' },
    ],
  },
  {
    id: 'khanda-chapu',
    name: 'Khanda Chapu',
    aksharas: 5,
    structure: '2 + 3',
    angas: 'Ta-ka · Ta-ki-ta — claps on 1, 3 and 4',
    feel: 'A brisk, asymmetric five with a built-in skip in its step.',
    description:
      'Five quick pulses grouped 2 + 3. The hand claps on the first pulse, then on the third and fourth, leaving the second and fifth silent. It often carries lighter, quicker pieces and tukkadas.',
    examples: ['Paridanamichite (Bilahari)', 'Narayana Ninna Namada (Suddha Dhanyasi)'],
    defaultBpm: 176,
    beats: [
      { kriya: 'clap', syllable: 'ta', angaStart: true, accent: true },
      { kriya: 'rest', syllable: 'ka' },
      { kriya: 'clap', syllable: 'ta', angaStart: true },
      { kriya: 'clap', syllable: 'ki' },
      { kriya: 'rest', syllable: 'ta' },
    ],
  },
]
