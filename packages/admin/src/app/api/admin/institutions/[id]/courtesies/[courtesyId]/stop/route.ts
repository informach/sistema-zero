import { forwardUpstream } from '@/server/forward'
import {
  courtesyNotFoundResponse,
  isUuid,
  notFoundResponse,
  stopInstitutionCourtesy,
} from '@/server/institutions'

/** Para a renovação da cortesia em uso: vale até o fim do mês e a vaga volta depois (Admin). */
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string; courtesyId: string }> },
) {
  const { id, courtesyId } = await params
  if (!isUuid(id)) return forwardUpstream(notFoundResponse())
  if (!isUuid(courtesyId)) return forwardUpstream(courtesyNotFoundResponse())
  return forwardUpstream(await stopInstitutionCourtesy(id, courtesyId))
}
