import { forwardUpstream } from '@/server/forward'
import { indicateInstitutionCourtesy, isUuid, notFoundResponse } from '@/server/institutions'

/** A equipe indica o bolsista a pedido da instituição, com o motivo (Admin). O e-mail sai do serviço. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!isUuid(id)) return forwardUpstream(notFoundResponse())
  const json = await req.json().catch(() => null)
  return forwardUpstream(await indicateInstitutionCourtesy(id, json))
}
