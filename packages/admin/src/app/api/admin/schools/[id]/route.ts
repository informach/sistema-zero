import { forwardUpstream } from '@/server/forward'
import { getSchool, isUuid, notFoundResponse, updateSchool } from '@/server/schools'

type Ctx = { params: Promise<{ id: string }> }

/** A escola e o bloco dela: contratos, cobranças, implantação, vagas e turmas (equipe). */
export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params
  if (!isUuid(id)) return forwardUpstream(notFoundResponse())
  return forwardUpstream(await getSchool(id))
}

/** O nome, o nome da unidade ou a situação (Admin). */
export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params
  if (!isUuid(id)) return forwardUpstream(notFoundResponse())
  const json = await req.json().catch(() => null)
  return forwardUpstream(await updateSchool(id, json))
}
