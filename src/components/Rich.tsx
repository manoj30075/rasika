import type { ReactNode } from 'react'
import type { Loose } from '../types'

export const humanize = (k: string) => k.replace(/[_-]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase())
const isUrl = (s: string) => /^https?:\/\/\S+$/.test(s)
const TITLE_KEYS = ['name', 'title', 'term', 'sabha', 'label', 'year', 'when', 'tip']
const HIDE = new Set(['id', 'sources', 'source', 'order', 'raga_id', 'composer_id', 'artist_id'])

function Text({ s }: { s: string }) {
  if (isUrl(s))
    return (
      <a href={s} target="_blank" rel="noopener noreferrer" className="break-all text-gold underline decoration-gold/40 underline-offset-4">
        {s.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}
      </a>
    )
  return <>{s}</>
}

/** Renders loosely-typed research JSON (strings, lists, nested objects) as tidy prose and cards. */
export function Rich({ value, depth = 0 }: { value: unknown; depth?: number }): ReactNode {
  if (value == null || value === '') return null
  if (typeof value === 'string')
    return (
      <div className="prose-r text-[0.96rem]">
        {value.split(/\n{2,}/).map((p, i) => (
          <p key={i}>
            <Text s={p} />
          </p>
        ))}
      </div>
    )
  if (typeof value === 'number' || typeof value === 'boolean') return <span>{String(value)}</span>
  if (Array.isArray(value)) {
    if (!value.length) return null
    if (value.every((v) => typeof v === 'string' || typeof v === 'number'))
      return (
        <ul className="space-y-2 text-[0.95rem] leading-relaxed text-[color-mix(in_oklab,var(--text)_86%,var(--muted))]">
          {value.map((v, i) => (
            <li key={i} className="flex gap-3">
              <span className="mt-[0.6rem] h-1.5 w-1.5 shrink-0 rounded-full bg-gold" aria-hidden />
              <span className="min-w-0">
                <Text s={String(v)} />
              </span>
            </li>
          ))}
        </ul>
      )
    return (
      <div className={`grid gap-3 ${value.length > 1 ? 'sm:grid-cols-2' : ''}`}>
        {value.map((v, i) => (
          <ObjectCard key={i} obj={v as Loose} depth={depth + 1} />
        ))}
      </div>
    )
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value as Loose).filter(([k, v]) => !HIDE.has(k) && v != null && v !== '' && !(Array.isArray(v) && !v.length))
    return (
      <div className="space-y-5">
        {entries.map(([k, v]) => (
          <div key={k}>
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-faint">{humanize(k)}</p>
            <Rich value={v} depth={depth + 1} />
          </div>
        ))}
      </div>
    )
  }
  return null
}

function ObjectCard({ obj, depth }: { obj: Loose; depth: number }) {
  if (!obj || typeof obj !== 'object') return <div className="card p-4 text-sm">{String(obj)}</div>
  const titleKey = TITLE_KEYS.find((k) => typeof obj[k] === 'string' || typeof obj[k] === 'number')
  const rest = Object.entries(obj).filter(([k, v]) => k !== titleKey && !HIDE.has(k) && v != null && v !== '' && !(Array.isArray(v) && !v.length))
  return (
    <div className="card p-4 sm:p-5">
      {titleKey && <h4 className="font-display text-lg font-medium leading-snug">{String(obj[titleKey])}</h4>}
      <div className={`space-y-2 ${titleKey ? 'mt-2' : ''}`}>
        {rest.map(([k, v]) =>
          typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean' ? (
            <p key={k} className="text-sm leading-relaxed text-muted">
              {rest.length > 1 && <span className="font-semibold text-[color-mix(in_oklab,var(--text)_80%,var(--muted))]">{humanize(k)}: </span>}
              {typeof v === 'boolean' ? (v ? 'Yes' : 'No') : <Text s={String(v)} />}
            </p>
          ) : (
            <div key={k} className="text-sm">
              <p className="mb-1 font-semibold text-[color-mix(in_oklab,var(--text)_80%,var(--muted))]">{humanize(k)}</p>
              <Rich value={v} depth={depth + 1} />
            </div>
          ),
        )}
      </div>
    </div>
  )
}
