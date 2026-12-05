import { forwardUpstream } from '@/server/forward'
import { createSchoolStep, isUuid, notFoundResponse } from '@/server/schools'

type Ctx = { params: Promise<{ id: string; contractId: string }> }

const itemNotFound = () =>
  notFoundResponse('SCHOOL_NOT_FOUND', 'Não encontramos este item nesta escola.')

/** Um passo ou encontro da implantação (Admin). */
export async function POST(req: Request, { params }: Ctx) {
  const { id, contractId } = await params
  if (!isUuid(id) || !isUuid(contractId)) return forwardUpstream(itemNotFound())
  const json = await req.json().catch(() => null)
  return forwardUpstream(await createSchoolStep(id, contractId, json))
}
