import { getBandTrackStartStats } from '@/server/band-authoring'
import { forwardUpstream } from '@/server/forward'

export const dynamic = 'force-dynamic'

type Ctx = { params: Promise<{ id: string }> }

/**
 * Quem já começou a trilha (lote FE): começaram e seguiram para outro curso dela, só os itens que
 * são curso, com o piso de privacidade. Números de alunos: nunca em cache.
 */
export async function GET(_request: Request, { params }: Ctx) {
  const { id } = await params
  const result = forwardUpstream(await getBandTrackStartStats(id))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
