import { Link } from 'react-router-dom'
import { Kolam } from '../components/Motifs'
import { Page } from '../components/ui'

export default function NotFound({ what = 'page' }: { what?: string }) {
  return (
    <Page className="grid min-h-[60vh] place-items-center text-center">
      <div>
        <Kolam className="mx-auto h-28 w-28 text-gold/50" />
        <h1 className="mt-6 text-4xl font-medium">Apaswaram.</h1>
        <p className="mt-2 text-muted">A wrong note — we couldn't find that {what}.</p>
        <Link to="/" className="btn btn-gold mt-6">
          Back to Sa
        </Link>
      </div>
    </Page>
  )
}
