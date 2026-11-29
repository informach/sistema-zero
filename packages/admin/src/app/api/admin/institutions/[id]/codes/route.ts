import { forwardUpstream } from '@/server/forward'
import { createInstitutionCode, isUuid, notFoundResponse } from '@/server/institutions'

/** Cria um código da instituição (Admin). Sem código, o serviço propõe um a partir do nome. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!isUuid(id)) return forwardUpstream(notFoundResponse())
  const json = await req.json().catch(() => null)
  return forwardUpstream(await createInstitutionCode(id, json))
}
