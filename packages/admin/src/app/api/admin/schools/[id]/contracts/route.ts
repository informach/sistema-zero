import { forwardUpstream } from '@/server/forward'
import { createSchoolContract, isUuid, notFoundResponse } from '@/server/schools'

/** O rascunho do contrato, com as faixas do dia congeladas (Admin). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!isUuid(id)) return forwardUpstream(notFoundResponse())
  const json = await req.json().catch(() => null)
  return forwardUpstream(await createSchoolContract(id, json))
}
