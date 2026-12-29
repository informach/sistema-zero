import { forwardUpstream } from '@/server/forward'
import { isUuid, notFoundResponse, resendSchoolInvitation } from '@/server/schools'

type Ctx = { params: Promise<{ id: string; invitationId: string }> }

const itemNotFound = () =>
  notFoundResponse('SCHOOL_NOT_FOUND', 'Não encontramos este item nesta escola.')

/** Reenvia um convite enviado ou vencido: link novo e prazo novo (Admin). */
export async function POST(_req: Request, { params }: Ctx) {
  const { id, invitationId } = await params
  if (!isUuid(id) || !isUuid(invitationId)) return forwardUpstream(itemNotFound())
  return forwardUpstream(await resendSchoolInvitation(id, invitationId))
}
