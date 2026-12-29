import { forwardUpstream } from '@/server/forward'
import {
  discardSchoolContract,
  isUuid,
  notFoundResponse,
  updateSchoolContract,
} from '@/server/schools'

type Ctx = { params: Promise<{ id: string; contractId: string }> }

const itemNotFound = () =>
  notFoundResponse('SCHOOL_NOT_FOUND', 'Não encontramos este item nesta escola.')

/** Muda o contrato: tudo no rascunho; em vigor, as vagas, os professores e o fim (Admin). */
export async function PATCH(req: Request, { params }: Ctx) {
  const { id, contractId } = await params
  if (!isUuid(id) || !isUuid(contractId)) return forwardUpstream(itemNotFound())
  const json = await req.json().catch(() => null)
  return forwardUpstream(await updateSchoolContract(id, contractId, json))
}

/** Descarta o rascunho (Admin). */
export async function DELETE(_req: Request, { params }: Ctx) {
  const { id, contractId } = await params
  if (!isUuid(id) || !isUuid(contractId)) return forwardUpstream(itemNotFound())
  return forwardUpstream(await discardSchoolContract(id, contractId))
}
