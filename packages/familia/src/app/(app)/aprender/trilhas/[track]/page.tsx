import { CourseCollectionPreview } from '@sistemazero/member-shell/components/course-collection-preview'
import { notFound, permanentRedirect } from 'next/navigation'
import { BandTrackPage, TrilhaQueFalhou } from '@/components/familia/learn/band-track-page'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { readTrilha } from '@/server/aprender'

export const dynamic = 'force-dynamic'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * A página de uma trilha (Mesa da família, lote 4, prancha Trilha): a leitura em
 * `server/aprender.ts` (`readTrilha`) e a tela em `BandTrackPage`. Os eixos 2D e 3D da criação
 * de jogos eram a escada da Jornada, que saiu: o endereço antigo leva ao Aprender.
 */
export default async function TrackPage({ params }: { params: Promise<{ track: string }> }) {
  const { track } = await params
  if (track === '2d' || track === '3d') permanentRedirect(FAMILIA_ROUTES.aprender)
  if (!UUID_RE.test(track)) notFound()
  const read = await readTrilha(track.toLowerCase())
  if (read.kind === 'previa') return <CourseCollectionPreview courses={read.courses} skin="adult" />
  if (read.kind === 'nao-encontrada') notFound()
  if (read.kind === 'falhou') return <TrilhaQueFalhou />
  return <BandTrackPage track={read.track} outras={read.outras} locked={read.locked} />
}
