import { forwardUpstream } from '@/server/forward'
import { isUuid, notFoundResponse, revokeInstitutionInvitation } from '@/server/institutions'

/** Cancela o convite (pendente ou vencido) ou retira a pessoa ativa da instituição (Admin). */
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string; invitationId: string }> },
) {
  const { id, invitationId } = await params
  if (!isUuid(id) || !isUuid(invitationId)) return forwardUpstream(notFoundResponse())
  return forwardUpstream(await revokeInstitutionInvitation(id, invitationId))
}
