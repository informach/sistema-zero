import { forwardUpstream } from '@/server/forward'
import { getInstitutionAssignments, isUuid, notFoundResponse } from '@/server/institutions'

/**
 * As tarefas e os planos combinados da instituição, só a lista (equipe; Famílias e Escolas, lote
 * 18): a contagem por fase e os 50 mais novos, sem nomes de crianças, sem objetivo e sem fatos.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!isUuid(id)) return forwardUpstream(notFoundResponse())
  return forwardUpstream(await getInstitutionAssignments(id))
}
