import { forwardUpstream } from '@/server/forward'
import { isUuid, notFoundResponse, updateSchoolCharge } from '@/server/schools'

type Ctx = { params: Promise<{ id: string; chargeId: string }> }

const itemNotFound = () =>
  notFoundResponse('SCHOOL_NOT_FOUND', 'Não encontramos este item nesta escola.')

/** O texto do Pix, o vencimento e a chave do arquivo da nota (Admin). */
export async function PATCH(req: Request, { params }: Ctx) {
  const { id, chargeId } = await params
  if (!isUuid(id) || !isUuid(chargeId)) return forwardUpstream(itemNotFound())
  const json = await req.json().catch(() => null)
  return forwardUpstream(await updateSchoolCharge(id, chargeId, json))
}
