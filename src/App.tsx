import { useEffect } from 'react'
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom'
import { Layout } from './components/Layout'
import { CommandPalette } from './components/CommandPalette'
import { TrackMenu, Toast } from './components/TrackMenu'
import { PlayerHost } from './player/PlayerHost'
import { MiniPlayer } from './player/MiniPlayer'
import { NowPlaying } from './player/NowPlaying'
import { usePlayer } from './store/player'
import { trackPageview } from './lib/analytics'
import Home from './pages/Home'
import { ArtistDetailPage, ArtistsPage } from './pages/Artists'
import { RagaDetailPage, RagasPage } from './pages/Ragas'
import MelakartaPage from './pages/Melakarta'
import { ComposerDetailPage, ComposersPage } from './pages/Composers'
import LearnPage from './pages/Learn'
import JourneyPage from './pages/Journey'
import SeasonPage from './pages/Season'
import LibraryPage from './pages/Library'
import SettingsPage from './pages/Settings'
import KhamasPage from './pages/Khamas'
import NotFound from './pages/NotFound'

function Shortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null
      if (el && (/input|textarea|select|button|a/i.test(el.tagName) || el.isContentEditable)) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const p = usePlayer.getState()
      if (e.code === 'Space' && p.queue.length) {
        e.preventDefault()
        p.toggle()
      } else if (e.key === 'ArrowRight' && e.shiftKey) p.next()
      else if (e.key === 'ArrowLeft' && e.shiftKey) p.prev()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return null
}


function Analytics() {
  const location = useLocation()
  useEffect(() => {
    trackPageview(location.pathname)
  }, [location.pathname])
  return null
}

function AppRoutes() {
  const location = useLocation()
  return (
    <Routes location={location} key={location.pathname}>
      <Route path="/" element={<Home />} />
      <Route path="/artists" element={<ArtistsPage />} />
      <Route path="/artists/:id" element={<ArtistDetailPage />} />
      <Route path="/ragas" element={<RagasPage />} />
      <Route path="/ragas/:id" element={<RagaDetailPage />} />
      <Route path="/melakarta" element={<MelakartaPage />} />
      <Route path="/composers" element={<ComposersPage />} />
      <Route path="/composers/:id" element={<ComposerDetailPage />} />
      <Route path="/learn" element={<LearnPage />} />
      <Route path="/journey" element={<JourneyPage />} />
      <Route path="/season" element={<SeasonPage />} />
      <Route path="/library" element={<LibraryPage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="/khamas" element={<KhamasPage />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default function App() {
  return (
    <HashRouter>
      <Analytics />
      <Layout>
        <AppRoutes />
      </Layout>
      {/* Player lives outside the routed tree so it survives every navigation. */}
      <PlayerHost />
      <MiniPlayer />
      <NowPlaying />
      <TrackMenu />
      <CommandPalette />
      <Toast />
      <Shortcuts />
    </HashRouter>
  )
}
