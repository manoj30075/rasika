import { useEffect, useState, type ReactNode } from 'react'
import { NavLink, Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { BookOpen, CalendarDays, CircleDot, Compass, Feather, Heart, Home, Menu, Moon, Music2, Search, Settings, Sun, Users, X } from 'lucide-react'
import { usePrefs, usePlayer } from '../store/player'
import { useUI } from '../store/ui'
import { Logo } from './Motifs'
import { KhamasFooter, KhamasMoreLink, KhamasNudge, KhamasSidebarLink } from './KhamasCta'

const NAV = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/artists', label: 'Artists', icon: Users },
  { to: '/ragas', label: 'Ragas', icon: Music2 },
  { to: '/melakarta', label: 'Melakarta', icon: CircleDot },
  { to: '/composers', label: 'Composers', icon: Feather },
  { to: '/journey', label: 'Journey', icon: Compass },
  { to: '/learn', label: 'Learn', icon: BookOpen },
  { to: '/season', label: 'December Season', icon: CalendarDays },
  { to: '/library', label: 'Library', icon: Heart },
  { to: '/settings', label: 'Settings', icon: Settings },
]
const TABS = [NAV[0], NAV[1], NAV[2], NAV[5]]
const MORE = [NAV[3], NAV[4], NAV[6], NAV[7], NAV[8], NAV[9]]

function ThemeToggle({ className = '' }: { className?: string }) {
  const theme = usePrefs((s) => s.theme)
  const toggle = usePrefs((s) => s.toggleTheme)
  return (
    <button type="button" className={`icon-btn ${className}`} onClick={toggle} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
      {theme === 'dark' ? <Sun size={19} aria-hidden /> : <Moon size={19} aria-hidden />}
    </button>
  )
}

export function Layout({ children }: { children: ReactNode }) {
  const theme = usePrefs((s) => s.theme)
  const setPalette = useUI((s) => s.setPalette)
  const hasTrack = usePlayer((s) => s.queue.length > 0)
  const [moreOpen, setMoreOpen] = useState(false)
  const loc = useLocation()

  useEffect(() => {
    const el = document.documentElement
    el.classList.toggle('dark', theme === 'dark')
    el.classList.toggle('light', theme === 'light')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0d0b1c' : '#f8f2e6')
  }, [theme])

  useEffect(() => {
    setMoreOpen(false)
    window.scrollTo({ top: 0 })
  }, [loc.pathname])

  const moreActive = MORE.some((m) => loc.pathname.startsWith(m.to)) || loc.pathname.startsWith('/khamas')

  return (
    <div className="min-h-dvh lg:pl-64">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-full focus:bg-gold focus:px-4 focus:py-2 focus:text-on-gold">
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-[color-mix(in_oklab,var(--bg-2)_80%,transparent)] px-4 py-6 backdrop-blur-xl lg:flex">
        <Link to="/" className="mb-7 flex items-center gap-3 rounded-xl px-2">
          <Logo className="h-10 w-10" />
          <span>
            <span className="block font-display text-2xl leading-none">Rasika</span>
            <span className="mt-1 block text-[0.62rem] uppercase tracking-[0.2em] text-faint">Carnatic music</span>
          </span>
        </Link>
        <button type="button" onClick={() => setPalette(true)} className="mb-4 flex h-11 items-center gap-2.5 rounded-xl border border-line bg-surface/60 px-3 text-sm text-muted hover:border-line-strong hover:text-text">
          <Search size={16} aria-hidden />
          <span className="flex-1 text-left">Search</span>
          <kbd className="rounded-md border border-line-strong px-1.5 py-0.5 text-[0.65rem] font-medium text-faint">⌘K</kbd>
        </button>
        <nav aria-label="Primary" className="flex flex-1 flex-col gap-0.5 overflow-y-auto">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex min-h-11 items-center gap-3 rounded-xl px-3 text-[0.92rem] font-medium transition-colors ${
                  isActive ? 'bg-[color-mix(in_oklab,var(--gold)_14%,transparent)] text-gold-soft' : 'text-muted hover:bg-[color-mix(in_oklab,var(--text)_6%,transparent)] hover:text-text'
                }`
              }
            >
              <Icon size={18} aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>
        <KhamasSidebarLink />
        <div className="flex items-center justify-between border-t border-line pt-3">
          <span className="px-2 text-xs text-faint">Theme</span>
          <ThemeToggle />
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="glass sticky top-0 z-30 flex items-center gap-1 !border-x-0 !border-t-0 px-3 pb-1.5 pt-[calc(env(safe-area-inset-top)+0.375rem)] lg:hidden">
        <Link to="/" className="flex flex-1 items-center gap-2.5 rounded-lg" aria-label="Rasika home">
          <Logo className="h-8 w-8" />
          <span className="font-display text-[1.35rem] leading-none">Rasika</span>
        </Link>
        <button type="button" className="icon-btn" onClick={() => setPalette(true)} aria-label="Search">
          <Search size={20} aria-hidden />
        </button>
        <ThemeToggle />
      </header>

      <div className={hasTrack ? 'pb-40 lg:pb-28' : 'pb-24 lg:pb-8'}>
        {children}
        <KhamasFooter />
      </div>

      {/* Mobile bottom tabs */}
      <nav aria-label="Primary" className="glass fixed inset-x-0 bottom-0 z-40 !border-x-0 !border-b-0 !bg-[color-mix(in_oklab,var(--bg-2)_93%,transparent)] pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {TABS.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `relative flex h-[3.75rem] flex-col items-center justify-center gap-1 text-[0.66rem] font-medium ${isActive ? 'text-gold-soft' : 'text-muted'}`}>
              {({ isActive }) => (
                <>
                  {isActive && <motion.span layoutId="tab-pill" className="absolute top-0 h-[3px] w-8 rounded-b-full bg-gradient-to-r from-gold to-saffron" />}
                  <Icon size={21} strokeWidth={isActive ? 2.3 : 1.8} aria-hidden />
                  {label}
                </>
              )}
            </NavLink>
          ))}
          <button type="button" onClick={() => setMoreOpen(true)} aria-haspopup="dialog" aria-expanded={moreOpen} className={`relative flex h-[3.75rem] flex-col items-center justify-center gap-1 text-[0.66rem] font-medium ${moreActive ? 'text-gold-soft' : 'text-muted'}`}>
            {moreActive && <motion.span layoutId="tab-pill" className="absolute top-0 h-[3px] w-8 rounded-b-full bg-gradient-to-r from-gold to-saffron" />}
            <Menu size={21} strokeWidth={moreActive ? 2.3 : 1.8} aria-hidden />
            More
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {moreOpen && (
          <>
            <motion.div className="fixed inset-0 z-[55] bg-black/55 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMoreOpen(false)} />
            <motion.div
              role="dialog"
              aria-label="More sections"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 400, damping: 38 }}
              className="fixed inset-x-0 bottom-0 z-[56] max-h-[min(90dvh,100%)] overflow-y-auto rounded-t-3xl border-t border-line bg-surface px-3 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-2 lg:hidden"
            >
              <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-line-strong" />
              <div className="flex items-center justify-between gap-2 px-2">
                <p className="font-display text-xl">Explore</p>
                <div className="flex items-center">
                  <KhamasMoreLink />
                  <button type="button" className="icon-btn" onClick={() => setMoreOpen(false)} aria-label="Close">
                    <X size={20} aria-hidden />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 p-1">
                {MORE.map(({ to, label, icon: Icon }) => (
                  <NavLink key={to} to={to} className={({ isActive }) => `flex min-h-14 items-center gap-3 rounded-2xl border px-4 text-sm font-medium ${isActive ? 'border-gold text-gold-soft' : 'border-line text-text'}`}>
                    <Icon size={19} className="text-gold" aria-hidden />
                    {label}
                  </NavLink>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <KhamasNudge />
    </div>
  )
}
