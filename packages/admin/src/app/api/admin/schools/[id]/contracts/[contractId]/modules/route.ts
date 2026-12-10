import { forwardUpstream } from '@/server/forward'
import { isUuid, notFoundResponse, setSchoolContractModules } from '@/server/schools'

type Ctx = { params: Promise<{ id: string; contractId: string }> }

const itemNotFound = () =>
  notFoundResponse('SCHOOL_NOT_FOUND', 'Não encontramos este item nesta escola.')

/** A Biblioteca Escolar e as turmas cobertas (Admin). */
export async function PUT(req: Request, { params }: Ctx) {
  const { id, contractId } = await params
  if (!isUuid(id) || !isUuid(contractId)) return forwardUpstream(itemNotFound())
  const json = await req.json().catch(() => null)
  return forwardUpstream(await setSchoolContractModules(id, contractId, json))
}
