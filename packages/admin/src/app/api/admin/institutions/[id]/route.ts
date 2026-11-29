import { forwardUpstream } from '@/server/forward'
import { getInstitution, isUuid, notFoundResponse, updateInstitution } from '@/server/institutions'

type Ctx = { params: Promise<{ id: string }> }

/** A instituição com códigos, convites pendentes e as últimas entradas da equipe (equipe). */
export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params
  if (!isUuid(id)) return forwardUpstream(notFoundResponse())
  return forwardUpstream(await getInstitution(id))
}

/** Nome, situação ou modos de contratação (Admin). */
export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params
  if (!isUuid(id)) return forwardUpstream(notFoundResponse())
  const json = await req.json().catch(() => null)
  return forwardUpstream(await updateInstitution(id, json))
}
