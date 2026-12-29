import { forwardUpstream } from '@/server/forward'
import { isUuid, notFoundResponse, noticeSchoolContract } from '@/server/schools'

type Ctx = { params: Promise<{ id: string; contractId: string }> }

const itemNotFound = () =>
  notFoundResponse('SCHOOL_NOT_FOUND', 'Não encontramos este item nesta escola.')

/** O aviso para sair: o fim fica 90 dias depois (Admin). */
export async function POST(req: Request, { params }: Ctx) {
  const { id, contractId } = await params
  if (!isUuid(id) || !isUuid(contractId)) return forwardUpstream(itemNotFound())
  const json = await req.json().catch(() => null)
  return forwardUpstream(await noticeSchoolContract(id, contractId, json))
}
