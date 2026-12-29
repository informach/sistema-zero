import { forwardUpstream } from '@/server/forward'
import { isUuid, markSchoolChargePaid, notFoundResponse } from '@/server/schools'

type Ctx = { params: Promise<{ id: string; chargeId: string }> }

const itemNotFound = () =>
  notFoundResponse('SCHOOL_NOT_FOUND', 'Não encontramos este item nesta escola.')

/** Em aberto vira paga (Admin). */
export async function POST(req: Request, { params }: Ctx) {
  const { id, chargeId } = await params
  if (!isUuid(id) || !isUuid(chargeId)) return forwardUpstream(itemNotFound())
  const json = await req.json().catch(() => null)
  return forwardUpstream(await markSchoolChargePaid(id, chargeId, json))
}
