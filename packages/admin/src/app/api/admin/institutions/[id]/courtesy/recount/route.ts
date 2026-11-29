import { forwardUpstream } from '@/server/forward'
import { isUuid, notFoundResponse, recountInstitutionCourtesy } from '@/server/institutions'

/** "Contar de novo agora": a contagem das famílias pagantes roda na hora (Admin). */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!isUuid(id)) return forwardUpstream(notFoundResponse())
  return forwardUpstream(await recountInstitutionCourtesy(id))
}
