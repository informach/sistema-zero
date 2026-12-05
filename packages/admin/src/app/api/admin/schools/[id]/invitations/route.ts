import { forwardUpstream } from '@/server/forward'
import { inviteSchoolManager, isUuid, notFoundResponse } from '@/server/schools'

/** Convida a gestão da escola por e-mail (Admin). O e-mail sai do serviço. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!isUuid(id)) return forwardUpstream(notFoundResponse())
  const json = await req.json().catch(() => null)
  return forwardUpstream(await inviteSchoolManager(id, json))
}
