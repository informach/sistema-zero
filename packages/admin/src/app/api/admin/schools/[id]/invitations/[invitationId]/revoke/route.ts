import { forwardUpstream } from '@/server/forward'
import { isUuid, notFoundResponse, revokeSchoolInvitation } from '@/server/schools'

type Ctx = { params: Promise<{ id: string; invitationId: string }> }

const itemNotFound = () =>
  notFoundResponse('SCHOOL_NOT_FOUND', 'Não encontramos este item nesta escola.')

/** Cancela o convite ou retira a pessoa da escola (Admin). */
export async function POST(_req: Request, { params }: Ctx) {
  const { id, invitationId } = await params
  if (!isUuid(id) || !isUuid(invitationId)) return forwardUpstream(itemNotFound())
  return forwardUpstream(await revokeSchoolInvitation(id, invitationId))
}
