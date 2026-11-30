import { Moon, Sun } from 'lucide-react'
import { BgPlaySwitch, ScreenOffHelp } from '../components/Background'
import { Page, PageHeader } from '../components/ui'
import { isIOS, isStandalone } from '../lib/platform'
import { usePrefs } from '../store/player'

export default function SettingsPage() {
  const theme = usePrefs((s) => s.theme)
  const toggleTheme = usePrefs((s) => s.toggleTheme)
  const ios = isIOS()
  const standalone = isStandalone()
  return (
    <Page>
      <PageHeader eyebrow="Settings" title="Listening & settings" lead="How Rasika plays, and how to keep the music going with the screen off." />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] lg:items-start">
        <div className="space-y-5">
          <section className="card p-5" aria-label="Playback">
            <p className="eyebrow mb-3">Playback</p>
            <BgPlaySwitch
              sub={
                <>
                  Tries to keep music going when you lock the screen or switch apps. Best effort — see the guide.
                  <span className="mt-1 block text-xs text-faint" data-testid="platform-line">
                    This device: {ios ? (standalone ? 'iPhone / iPad · home-screen app' : 'iPhone / iPad · Safari') : standalone ? 'installed app' : 'browser'}
                    {!ios && ' — usually not needed here; browsers on computers keep playing in the background.'}
                  </span>
                </>
              }
            />
          </section>

          <section className="card p-5" aria-label="Visit counts">
            <p className="eyebrow mb-1">Visit counts</p>
            <p className="text-sm leading-relaxed text-muted">
              Rasika records anonymous page views: the page path, the site you arrived from if the browser sends it, and any campaign tags on the link. We do not use cookies, and we do not store names, emails or other personal details. If your browser sends a Do Not Track request, the visit is not recorded.
            </p>
          </section>

          <section className="card flex items-center justify-between gap-4 p-5" aria-label="Appearance">
            <div>
              <p className="eyebrow mb-1">Appearance</p>
              <p className="font-medium">{theme === 'dark' ? 'Dark' : 'Light'} theme</p>
            </div>
            <button type="button" className="btn btn-ghost" onClick={toggleTheme}>
              {theme === 'dark' ? <Sun size={16} aria-hidden /> : <Moon size={16} aria-hidden />} Switch to {theme === 'dark' ? 'light' : 'dark'}
            </button>
          </section>
        </div>
        <ScreenOffHelp />
      </div>
    </Page>
  )
}
