export const KHAMAS_PLACEMENTS = ['nav', 'footer', 'nudge', 'apppage'] as const
export type KhamasPlacement = (typeof KHAMAS_PLACEMENTS)[number]

export const KHAMAS_YOUTUBE_SUBSCRIBE = 'https://www.youtube.com/@khamasapp?sub_confirmation=1'

export const NUDGE_DISMISS_KEY = 'rasika-khamas-nudge-dismissed'
const ENGAGE_START_KEY = 'rasika-khamas-engage-start'
const ENGAGE_PATHS_KEY = 'rasika-khamas-engage-paths'

export function isKhamasPlacement(value: string | null | undefined): value is KhamasPlacement {
  return !!value && (KHAMAS_PLACEMENTS as readonly string[]).includes(value)
}

export function khamasPagePath(placement: Exclude<KhamasPlacement, 'apppage'>) {
  return `/khamas?from=${placement}`
}

export type KhamasJoinIntent = 'app' | 'subscribe'

/** Sign-up URL for the Khamas beta / early-access list, tagged for attribution. */
export function khamasJoinUrl(
  placement: KhamasPlacement | 'more' | 'get-app' = 'get-app',
  intent: KhamasJoinIntent = 'app',
) {
  const url = new URL('https://khamas.app/join/')
  // `r` is what the waitlist dashboard and landing_page field use to attribute sign-ups.
  // UTMs are also kept so the form's hidden fields still record Rasika as the source.
  url.searchParams.set('r', intent === 'subscribe' ? 'rasika-subscribe' : 'rasika')
  url.searchParams.set('utm_source', 'rasika')
  url.searchParams.set('utm_medium', 'referral')
  url.searchParams.set('utm_campaign', 'prelaunch')
  url.searchParams.set('utm_content', intent === 'subscribe' ? `subscribe-${placement}` : placement)
  return url.toString()
}

export function nudgeWasDismissed() {
  try {
    return localStorage.getItem(NUDGE_DISMISS_KEY) === '1'
  } catch {
    return false
  }
}

export function dismissNudge() {
  try {
    localStorage.setItem(NUDGE_DISMISS_KEY, '1')
  } catch {
    /* ignore quota / private mode */
  }
}

function readPaths(): string[] {
  try {
    const raw = sessionStorage.getItem(ENGAGE_PATHS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((p) => typeof p === 'string') : []
  } catch {
    return []
  }
}

export function recordEngagedPath(pathname: string) {
  try {
    const paths = readPaths()
    if (!paths.includes(pathname)) {
      paths.push(pathname)
      sessionStorage.setItem(ENGAGE_PATHS_KEY, JSON.stringify(paths))
    }
    if (!sessionStorage.getItem(ENGAGE_START_KEY)) {
      sessionStorage.setItem(ENGAGE_START_KEY, String(Date.now()))
    }
  } catch {
    /* ignore */
  }
}

export function hasVisitedKhamasPage() {
  return readPaths().includes('/khamas')
}

export function engagedPageCount() {
  return readPaths().length
}

export function engageStartMs() {
  try {
    const n = Number(sessionStorage.getItem(ENGAGE_START_KEY))
    return Number.isFinite(n) && n > 0 ? n : Date.now()
  } catch {
    return Date.now()
  }
}

/** True when the visitor has scrolled through most of a reasonably tall page. */
export function hasScrolledMostOfPage() {
  const el = document.documentElement
  const tallEnough = el.scrollHeight >= window.innerHeight + 400
  if (!tallEnough) return false
  const progressed = window.scrollY + window.innerHeight
  return progressed >= el.scrollHeight * 0.75
}
