import { notFound, permanentRedirect } from 'next/navigation'
import { BandTrackPage } from '@/components/familia/learn/band-track-page'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'

export const dynamic = 'force-dynamic'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * A página de uma trilha (trilhas por faixa, U2): a trilha da faixa Realizador ou livre, pelo id
 * (`BandTrackPage`). Os eixos 2D e 3D da criação de jogos eram a escada da Jornada, que saiu: o
 * endereço antigo leva ao Aprender, onde está a trilha Criação de Jogos.
 */
export default async function TrackPage({ params }: { params: Promise<{ track: string }> }) {
  const { track } = await params
  if (track === '2d' || track === '3d') permanentRedirect(FAMILIA_ROUTES.aprender)
  if (!UUID_RE.test(track)) notFound()
  // Chamada direta: a página já é assíncrona, e a trilha monta no mesmo render (sem Suspense).
  return BandTrackPage({ trackId: track.toLowerCase() })
}
