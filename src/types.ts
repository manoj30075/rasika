export interface Piece {
  title: string
  raga?: string | null
  composer?: string | null
  tala?: string | null
}

export interface Artist {
  id: string
  name: string
  era: 'legend' | 'contemporary' | string
  type: string
  years?: string | null
  born_place?: string | null
  gurus: string[]
  bani?: string | null
  bio?: string | null
  style?: string | null
  awards: string[]
  signature_pieces: Piece[]
  start_here?: string | null
  official_site?: string | null
  sources: string[]
}

export interface Raga {
  id: string
  name: string
  melakarta_number?: number | string | null
  parent_melakarta?: string | null
  type: 'melakarta' | 'janya' | string
  arohanam?: string | null
  avarohanam?: string | null
  mood?: string | null
  time?: string | null
  description?: string | null
  famous_kritis: Piece[]
  sources: string[]
}

export interface Composer {
  id: string
  name: string
  years?: string | null
  language?: string | null
  mudra?: string | null
  place?: string | null
  bio?: string | null
  famous_works: Piece[]
  sources: string[]
}

export interface Concept {
  id: string
  term: string
  short?: string | null
  long?: string | null
  category?: string | null
}

export interface JourneyItem {
  title: string
  raga?: string | null
  composer?: string | null
  artist?: string | null
  why?: string | null
}

export interface JourneyStep {
  week: number
  title: string
  goal?: string | null
  ragas: string[]
  listening: JourneyItem[]
  notes?: string | null
}

export type Loose = Record<string, unknown>

export interface Track {
  id: string
  title: string
  artist_ids: string[]
  raga_id?: string | null
  composer_id?: string | null
  tala?: string | null
  type?: string | null
  channel?: string | null
  duration?: number | null
  journey?: string[]
}
