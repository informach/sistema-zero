import { forwardUpstream } from '@/server/forward'
import { inviteInstitutionPerson, isUuid, notFoundResponse } from '@/server/institutions'

/** Convida alguém para trabalhar na instituição, com o papel (Admin). O e-mail sai do serviço. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!isUuid(id)) return forwardUpstream(notFoundResponse())
  const json = await req.json().catch(() => null)
  return forwardUpstream(await inviteInstitutionPerson(id, json))
}
