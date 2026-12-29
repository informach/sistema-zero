import { forwardUpstream } from '@/server/forward'
import { activateSchoolContract, isUuid, notFoundResponse } from '@/server/schools'

type Ctx = { params: Promise<{ id: string; contractId: string }> }

const itemNotFound = () =>
  notFoundResponse('SCHOOL_NOT_FOUND', 'Não encontramos este item nesta escola.')

/** Rascunho vira contrato em vigor (Admin). */
export async function POST(_req: Request, { params }: Ctx) {
  const { id, contractId } = await params
  if (!isUuid(id) || !isUuid(contractId)) return forwardUpstream(itemNotFound())
  return forwardUpstream(await activateSchoolContract(id, contractId))
}
