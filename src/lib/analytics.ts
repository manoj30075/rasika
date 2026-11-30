/**
 * Anonymous visit counts for Rasika. No cookies, no personal data, no IPs.
 * Posts to the Appwrite "pageviews" collection (create-only for visitors).
 * Respects Do Not Track. Failures are swallowed so the site never waits on this.
 */
const ENDPOINT =
  'https://nyc.cloud.appwrite.io/v1/databases/waitlist/collections/pageviews/documents'
const PROJECT = 'khamas-waitlist'
const SID_KEY = 'rasika-pv-sid'
const FIRST_KEY = 'rasika-pv-first'

export type AnalyticsEvent = 'pageview' | 'join_click' | 'nudge_shown'

type FirstTouch = {
  referrer: string
  utm_source: string
  utm_medium: string
  utm_campaign: string
  utm_content: string
}

let memorySid = ''
let memoryFirst: FirstTouch | null = null

function doNotTrack(): boolean {
  try {
    const nav = navigator as Navigator & { msDoNotTrack?: string }
    const win = window as Window & { doNotTrack?: string }
    const flag = String(nav.doNotTrack ?? win.doNotTrack ?? nav.msDoNotTrack ?? '')
    return flag === '1' || flag === 'yes'
  } catch {
    return false
  }
}

function clip(value: string, max: number): string {
  return value.trim().slice(0, max)
}

function sessionId(): string {
  try {
    const existing = sessionStorage.getItem(SID_KEY)
    if (existing && existing.length >= 16 && existing.length <= 64) return existing
    const id = crypto.randomUUID()
    sessionStorage.setItem(SID_KEY, id)
    return id
  } catch {
    if (!memorySid) {
      try {
        memorySid = crypto.randomUUID()
      } catch {
        memorySid = `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`
      }
    }
    return memorySid
  }
}

function locationParams(): URLSearchParams {
  const merged = new URLSearchParams()
  try {
    const search = new URLSearchParams(window.location.search)
    search.forEach((value, key) => merged.set(key, value))
    const hash = window.location.hash || ''
    const q = hash.indexOf('?')
    if (q >= 0) {
      new URLSearchParams(hash.slice(q + 1)).forEach((value, key) => {
        if (!merged.get(key)) merged.set(key, value)
      })
    }
  } catch {
    /* ignore malformed URLs */
  }
  return merged
}

function referrerHost(): string {
  try {
    const raw = document.referrer
    if (!raw) return ''
    const url = new URL(raw)
    if (url.hostname === window.location.hostname) return ''
    return clip(url.hostname.replace(/^www\./i, '').toLowerCase(), 100)
  } catch {
    return ''
  }
}

function emptyFirst(): FirstTouch {
  return { referrer: '', utm_source: '', utm_medium: '', utm_campaign: '', utm_content: '' }
}

function readStoredFirst(): FirstTouch | null {
  if (memoryFirst) return memoryFirst
  try {
    const raw = sessionStorage.getItem(FIRST_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<FirstTouch>
    return {
      referrer: typeof parsed.referrer === 'string' ? parsed.referrer : '',
      utm_source: typeof parsed.utm_source === 'string' ? parsed.utm_source : '',
      utm_medium: typeof parsed.utm_medium === 'string' ? parsed.utm_medium : '',
      utm_campaign: typeof parsed.utm_campaign === 'string' ? parsed.utm_campaign : '',
      utm_content: typeof parsed.utm_content === 'string' ? parsed.utm_content : '',
    }
  } catch {
    return null
  }
}

function writeStoredFirst(first: FirstTouch): void {
  memoryFirst = first
  try {
    sessionStorage.setItem(FIRST_KEY, JSON.stringify(first))
  } catch {
    /* private mode / quota — in-memory first-touch still works for this tab */
  }
}

function firstTouch(): FirstTouch {
  const params = locationParams()
  const incoming: FirstTouch = {
    referrer: referrerHost(),
    utm_source: clip(params.get('utm_source') || '', 100),
    utm_medium: clip(params.get('utm_medium') || '', 100),
    utm_campaign: clip(params.get('utm_campaign') || '', 100),
    utm_content: clip(params.get('utm_content') || '', 100),
  }
  const saved = readStoredFirst() ?? emptyFirst()
  const merged: FirstTouch = {
    referrer: saved.referrer || incoming.referrer,
    utm_source: saved.utm_source || incoming.utm_source,
    utm_medium: saved.utm_medium || incoming.utm_medium,
    utm_campaign: saved.utm_campaign || incoming.utm_campaign,
    utm_content: saved.utm_content || incoming.utm_content,
  }
  writeStoredFirst(merged)
  return merged
}

/** Hash route only, e.g. `/` or `/khamas`. */
export function analyticsPath(pathname?: string): string {
  if (pathname && pathname.startsWith('/')) return clip(pathname, 200) || '/'
  try {
    const hash = window.location.hash || '#/'
    const raw = hash.replace(/^#/, '')
    const path = raw.split('?')[0] || '/'
    const normalized = path.startsWith('/') ? path : `/${path}`
    return clip(normalized, 200) || '/'
  } catch {
    return '/'
  }
}

function optional(value: string): string | undefined {
  return value ? value : undefined
}

export function track(event: AnalyticsEvent, pathname?: string): void {
  if (typeof window === 'undefined') return
  if (doNotTrack()) return
  const first = firstTouch()
  const data: Record<string, string> = {
    ts: new Date().toISOString(),
    path: analyticsPath(pathname),
    session_id: sessionId(),
    event,
  }
  const referrer = optional(first.referrer)
  const utm_source = optional(first.utm_source)
  const utm_medium = optional(first.utm_medium)
  const utm_campaign = optional(first.utm_campaign)
  const utm_content = optional(first.utm_content)
  if (referrer) data.referrer = referrer
  if (utm_source) data.utm_source = utm_source
  if (utm_medium) data.utm_medium = utm_medium
  if (utm_campaign) data.utm_campaign = utm_campaign
  if (utm_content) data.utm_content = utm_content

  try {
    void fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Appwrite-Project': PROJECT,
      },
      body: JSON.stringify({ documentId: 'unique()', data }),
      keepalive: true,
      mode: 'cors',
      credentials: 'omit',
    }).catch(() => {
      /* non-blocking; a missed count is fine */
    })
  } catch {
    /* ignore */
  }
}

export function trackPageview(pathname?: string): void {
  track('pageview', pathname)
}

export function trackJoinClick(pathname?: string): void {
  track('join_click', pathname)
}

export function trackNudgeShown(pathname?: string): void {
  track('nudge_shown', pathname)
}
