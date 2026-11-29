import { forwardUpstream } from '@/server/forward'
import { isUuid, notFoundResponse, resendInstitutionInvitation } from '@/server/institutions'

/** Reenvia um convite pendente ou vencido: link novo e prazo novo (Admin). */
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string; invitationId: string }> },
) {
  const { id, invitationId } = await params
  if (!isUuid(id) || !isUuid(invitationId)) return forwardUpstream(notFoundResponse())
  return forwardUpstream(await resendInstitutionInvitation(id, invitationId))
}
