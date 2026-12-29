import { forwardUpstream } from '@/server/forward'
import { deleteSchoolStep, isUuid, notFoundResponse, updateSchoolStep } from '@/server/schools'

type Ctx = { params: Promise<{ id: string; stepId: string }> }

const itemNotFound = () =>
  notFoundResponse('SCHOOL_NOT_FOUND', 'Não encontramos este item nesta escola.')

/** Muda o passo; `done` marca feito ou desmarca (Admin). */
export async function PATCH(req: Request, { params }: Ctx) {
  const { id, stepId } = await params
  if (!isUuid(id) || !isUuid(stepId)) return forwardUpstream(itemNotFound())
  const json = await req.json().catch(() => null)
  return forwardUpstream(await updateSchoolStep(id, stepId, json))
}

/** Apaga o passo (Admin). */
export async function DELETE(_req: Request, { params }: Ctx) {
  const { id, stepId } = await params
  if (!isUuid(id) || !isUuid(stepId)) return forwardUpstream(itemNotFound())
  return forwardUpstream(await deleteSchoolStep(id, stepId))
}
