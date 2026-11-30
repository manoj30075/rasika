import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Smartphone, X } from 'lucide-react'
import { trackNudgeShown } from '../lib/analytics'
import { usePlayer } from '../store/player'
import {
  dismissNudge,
  engagedPageCount,
  engageStartMs,
  hasScrolledMostOfPage,
  hasVisitedKhamasPage,
  khamasPagePath,
  nudgeWasDismissed,
  recordEngagedPath,
} from '../lib/khamas'

const ENGAGE_MS = 60_000

/** Quiet desktop-sidebar link, visually lighter than primary nav. */
export function KhamasSidebarLink() {
  return (
    <NavLink
      to={khamasPagePath('nav')}
      className={({ isActive }) =>
        `mb-3 flex min-h-10 items-center gap-2.5 rounded-xl px-3 text-[0.82rem] font-medium transition-colors ${
          isActive ? 'text-gold-soft' : 'text-faint hover:bg-[color-mix(in_oklab,var(--text)_6%,transparent)] hover:text-text'
        }`
      }
    >
      <Smartphone size={16} aria-hidden />
      Khamas app
    </NavLink>
  )
}

/** Quiet site-wide footer — a text link, not a promotional bar. */
export function KhamasFooter() {
  return (
    <footer className="mx-auto w-full max-w-6xl px-4 pb-3 pt-6 sm:px-6 lg:px-10">
      <p className="text-center text-xs text-faint sm:text-left">
        <Link to={khamasPagePath('footer')} className="rounded-sm hover:text-muted">
          Khamas app
        </Link>
      </p>
    </footer>
  )
}

/** Quiet text link in the mobile “More” sheet header, always on-screen. */
export function KhamasMoreLink() {
  return (
    <NavLink
      to={khamasPagePath('nav')}
      className={({ isActive }) =>
        `rounded-lg px-2 py-1 text-sm font-medium ${isActive ? 'text-gold-soft' : 'text-faint hover:text-text'}`
      }
    >
      Khamas app
    </NavLink>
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
    const maybeShow = () => {
      if (shown || nudgeWasDismissed()) return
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
