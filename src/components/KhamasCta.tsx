import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Smartphone, X } from 'lucide-react'
import { trackJoinClick, trackNudgeShown } from '../lib/analytics'
import { usePlayer } from '../store/player'
import {
  dismissNudge,
  engagedPageCount,
  engageStartMs,
  hasScrolledMostOfPage,
  hasVisitedKhamasPage,
  khamasJoinUrl,
  khamasPagePath,
  KHAMAS_YOUTUBE_SUBSCRIBE,
  nudgeWasDismissed,
  recordEngagedPath,
  type KhamasPlacement,
} from '../lib/khamas'

const ENGAGE_MS = 60_000

function JoinLink({
  placement,
  intent,
  className,
  children,
}: {
  placement: KhamasPlacement | 'more'
  intent: 'app' | 'subscribe'
  className: string
  children: ReactNode
}) {
  return (
    <a
      href={khamasJoinUrl(placement, intent)}
      className={className}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => trackJoinClick(`/${intent}-${placement}`)}
    >
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}

/** Visible desktop-sidebar actions: get the app, and subscribe for updates. */
export function KhamasSidebarLink() {
  return (
    <div className="mb-3 rounded-2xl border border-line bg-surface/50 p-3">
      <p className="px-0.5 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-faint">Khamas</p>
      <JoinLink placement="nav" intent="app" className="btn btn-gold mt-2 w-full !min-h-10 !px-3 !text-[0.8rem]">
        Get the Khamas app
      </JoinLink>
      <JoinLink placement="nav" intent="subscribe" className="btn btn-ghost mt-2 w-full !min-h-10 !px-3 !text-[0.8rem]">
        Subscribe
      </JoinLink>
      <NavLink
        to={khamasPagePath('nav')}
        className={({ isActive }) =>
          `mt-2 flex min-h-8 items-center justify-center gap-1.5 text-[0.72rem] font-medium ${
            isActive ? 'text-gold-soft' : 'text-faint hover:text-muted'
          }`
        }
      >
        <Smartphone size={13} aria-hidden />
        What’s in the app
      </NavLink>
    </div>
  )
}

/** Site-wide footer with a clear app link and a subscribe button. */
export function KhamasFooter() {
  return (
    <footer className="mx-auto w-full max-w-6xl px-4 pb-3 pt-8 sm:px-6 lg:px-10">
      <div className="rounded-2xl border border-line bg-[color-mix(in_oklab,var(--surface)_70%,transparent)] px-4 py-5 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:px-6">
        <div className="min-w-0">
          <p className="font-display text-lg leading-tight sm:text-xl">The Khamas app</p>
          <p className="mt-1 max-w-md text-sm leading-relaxed text-muted">
            A free beta for iPhone, iPad and Apple TV. Subscribe to get updates and an invite.
          </p>
          <p className="mt-2 text-xs text-faint">
            <Link to={khamasPagePath('footer')} className="rounded-sm hover:text-muted">
              What’s in the app
            </Link>
            <span aria-hidden> · </span>
            <a
              href={KHAMAS_YOUTUBE_SUBSCRIBE}
              className="rounded-sm hover:text-muted"
              target="_blank"
              rel="noopener noreferrer"
            >
              YouTube
              <span className="sr-only"> (subscribe, opens in a new tab)</span>
            </a>
          </p>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2 sm:mt-0 sm:shrink-0">
          <JoinLink placement="footer" intent="app" className="btn btn-gold">
            Get the Khamas app
          </JoinLink>
          <JoinLink placement="footer" intent="subscribe" className="btn btn-ghost">
            Subscribe
          </JoinLink>
        </div>
      </div>
    </footer>
  )
}

/** App and subscribe actions in the mobile “More” sheet. */
export function KhamasMoreActions() {
  return (
    <div className="mt-3 rounded-2xl border border-line bg-surface-2/60 p-3">
      <p className="px-0.5 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-faint">Khamas</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <JoinLink placement="more" intent="app" className="btn btn-gold min-w-0 flex-1 !px-3 !text-[0.8rem]">
          Get the Khamas app
        </JoinLink>
        <JoinLink placement="more" intent="subscribe" className="btn btn-ghost min-w-0 flex-1 !px-3 !text-[0.8rem]">
          Subscribe
        </JoinLink>
      </div>
      <NavLink
        to={khamasPagePath('nav')}
        className={({ isActive }) =>
          `mt-2 flex min-h-8 items-center justify-center text-[0.75rem] font-medium ${
            isActive ? 'text-gold-soft' : 'text-faint hover:text-muted'
          }`
        }
      >
        What’s in the app
      </NavLink>
    </div>
  )
}

/**
 * Soft, dismissible note after real engagement: most of a page scrolled,
 * two or more pages visited, or about a minute on the site. Never a modal.
 */
export function KhamasNudge() {
  const loc = useLocation()
  const hasTrack = usePlayer((s) => s.queue.length > 0)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (visible) trackNudgeShown()
  }, [visible])

  useEffect(() => {
    recordEngagedPath(loc.pathname)
    if (nudgeWasDismissed() || loc.pathname === '/khamas' || hasVisitedKhamasPage()) {
      setVisible(false)
      return
    }

    let shown = false
    const footerOnScreen = () => {
      const el = document.querySelector('footer')
      if (!el) return false
      const r = el.getBoundingClientRect()
      return r.top < window.innerHeight && r.bottom > 0
    }
    const maybeShow = () => {
      if (nudgeWasDismissed()) return
      if (footerOnScreen()) {
        setVisible(false)
        return
      }
      if (shown) return
      const waited = Date.now() - engageStartMs() >= ENGAGE_MS
      const pages = engagedPageCount() >= 2
      const scrolled = hasScrolledMostOfPage()
      if (waited || pages || scrolled) {
        shown = true
        setVisible(true)
      }
    }

    maybeShow()
    const onScroll = () => maybeShow()
    window.addEventListener('scroll', onScroll, { passive: true })
    const remain = Math.max(0, ENGAGE_MS - (Date.now() - engageStartMs()))
    const timer = window.setTimeout(maybeShow, remain + 50)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.clearTimeout(timer)
    }
  }, [loc.pathname])

  const close = () => {
    dismissNudge()
    setVisible(false)
  }

  const bottom = hasTrack
    ? 'bottom-[calc(10.5rem+env(safe-area-inset-bottom))] lg:bottom-28'
    : 'bottom-[calc(5.25rem+env(safe-area-inset-bottom))] lg:bottom-8'

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="note"
          aria-label="Khamas app"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className={`glass fixed right-3 z-[35] max-w-[20.5rem] rounded-2xl p-3.5 shadow-lg lg:right-6 ${bottom}`}
        >
          <div className="flex items-start gap-2.5">
            <p className="min-w-0 flex-1 text-sm leading-relaxed text-muted">
              Enjoying this? The Khamas app takes the same listening room to iPhone, iPad and Apple TV.{' '}
              <Link to={khamasPagePath('nudge')} className="font-semibold text-gold hover:text-gold-soft" onClick={close}>
                See the app
              </Link>
            </p>
            <button type="button" className="icon-btn !h-8 !w-8 shrink-0" onClick={close} aria-label="Dismiss">
              <X size={16} aria-hidden />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
