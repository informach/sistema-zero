import { forwardUpstream } from '@/server/forward'
import {
  getInstitutionMural,
  isUuid,
  notFoundResponse,
  setInstitutionMural,
} from '@/server/institutions'

type Ctx = { params: Promise<{ id: string }> }

/** O mural da instituição: ligado ou não, as famílias que autorizaram e a sincronização (equipe). */
export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params
  if (!isUuid(id)) return forwardUpstream(notFoundResponse())
  return forwardUpstream(await getInstitutionMural(id))
}

/** Liga ou desliga o mural da clínica, com o motivo (Admin). Escola e projeto: `MURAL_NOT_CLINIC`. */
export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params
  if (!isUuid(id)) return forwardUpstream(notFoundResponse())
  const json = await req.json().catch(() => null)
  return forwardUpstream(await setInstitutionMural(id, json))
}
