import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import { artistById, ragaById, trackById } from '../data'
import { usePlayer, usePrefs } from '../store/player'
import { ArtistCard } from '../components/Cards'
import { TrackList } from '../components/TrackList'
import { EmptyState, Page, PageHeader, PlayAll, SectionTitle } from '../components/ui'
import type { Track } from '../types'

export default function LibraryPage() {
  const likes = usePrefs((s) => s.likes)
  const likedArtists = usePrefs((s) => s.likedArtists)
  const likedRagas = usePrefs((s) => s.likedRagas)
  const history = usePlayer((s) => s.history)
  const liked = likes.map((id) => trackById.get(id)).filter((t): t is Track => !!t)
  const recent = history.map((h) => trackById.get(h.id)).filter((t): t is Track => !!t)
  const la = likedArtists.map((id) => artistById.get(id)).filter((a) => !!a)
  const lr = likedRagas.map((id) => ragaById.get(id)).filter((r) => !!r)
  const empty = !liked.length && !recent.length && !la.length && !lr.length

  return (
    <Page>
      <PageHeader eyebrow="Yours" title="Library" lead="Recordings, artists and ragas you have marked with a heart, kept on this device." />
      {empty && (
        <EmptyState icon={<Heart size={28} />} title="Nothing saved yet">
          Tap the heart on any recording, artist or raga and it will wait for you here.
          <div className="mt-4">
            <Link to="/artists" className="btn btn-gold">
              Find something to love
            </Link>
          </div>
        </EmptyState>
      )}
      {liked.length > 0 && (
        <>
          <SectionTitle title="Favourite recordings" sub={`${liked.length} saved`} action={<PlayAll tracks={liked} context="Favourites" />} />
          <TrackList tracks={liked} context="Favourites" />
        </>
      )}
      {la.length > 0 && (
        <>
          <SectionTitle title="Artists you follow" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {la.map((a) => (
              <ArtistCard key={a!.id} artist={a!} />
            ))}
          </div>
        </>
      )}
      {lr.length > 0 && (
        <>
          <SectionTitle title="Ragas you love" />
          <div className="flex flex-wrap gap-2">
            {lr.map((r) => (
              <Link key={r!.id} to={`/ragas/${r!.id}`} className="chip !min-h-11 !px-5 font-display !text-base">
                {r!.name}
              </Link>
            ))}
          </div>
        </>
      )}
      {recent.length > 0 && (
        <>
          <SectionTitle title="Recently played" />
          <TrackList tracks={recent} context="Recently played" limit={20} />
        </>
      )}
    </Page>
  )
}
