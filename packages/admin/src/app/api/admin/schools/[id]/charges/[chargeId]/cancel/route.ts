import { forwardUpstream } from '@/server/forward'
import { cancelSchoolCharge, isUuid, notFoundResponse } from '@/server/schools'

type Ctx = { params: Promise<{ id: string; chargeId: string }> }

const itemNotFound = () =>
  notFoundResponse('SCHOOL_NOT_FOUND', 'Não encontramos este item nesta escola.')

/** Em aberto vira cancelada (Admin). */
export async function POST(_req: Request, { params }: Ctx) {
  const { id, chargeId } = await params
  if (!isUuid(id) || !isUuid(chargeId)) return forwardUpstream(itemNotFound())
  return forwardUpstream(await cancelSchoolCharge(id, chargeId))
}
