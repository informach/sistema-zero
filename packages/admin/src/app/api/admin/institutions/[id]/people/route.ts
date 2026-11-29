import { forwardUpstream } from '@/server/forward'
import { isUuid, listInstitutionPeople, notFoundResponse } from '@/server/institutions'

/** Quem trabalha na instituição e os convites, mais novos primeiro (equipe). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!isUuid(id)) return forwardUpstream(notFoundResponse())
  return forwardUpstream(await listInstitutionPeople(id))
}
