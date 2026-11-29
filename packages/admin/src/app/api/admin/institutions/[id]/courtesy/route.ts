import { forwardUpstream } from '@/server/forward'
import { getInstitutionCourtesy, isUuid, notFoundResponse } from '@/server/institutions'

/** O plano de cortesia da instituição: a contagem do dia, as vagas e cada cortesia (equipe). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!isUuid(id)) return forwardUpstream(notFoundResponse())
  return forwardUpstream(await getInstitutionCourtesy(id))
}
