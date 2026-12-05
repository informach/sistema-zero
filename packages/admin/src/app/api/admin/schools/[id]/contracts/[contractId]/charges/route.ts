import { forwardUpstream } from '@/server/forward'
import { createSchoolCharge, isUuid, notFoundResponse } from '@/server/schools'

type Ctx = { params: Promise<{ id: string; contractId: string }> }

const itemNotFound = () =>
  notFoundResponse('SCHOOL_NOT_FOUND', 'Não encontramos este item nesta escola.')

/** A cobrança do mês ou a implantação; o valor sai do contrato (Admin). */
export async function POST(req: Request, { params }: Ctx) {
  const { id, contractId } = await params
  if (!isUuid(id) || !isUuid(contractId)) return forwardUpstream(itemNotFound())
  const json = await req.json().catch(() => null)
  return forwardUpstream(await createSchoolCharge(id, contractId, json))
}
