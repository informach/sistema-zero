import { forwardUpstream } from '@/server/forward'
import {
  cancelInstitutionCourtesy,
  courtesyNotFoundResponse,
  isUuid,
  notFoundResponse,
} from '@/server/institutions'

/** Cancela a indicação que a família ainda não aceitou; a vaga volta (Admin). */
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string; courtesyId: string }> },
) {
  const { id, courtesyId } = await params
  if (!isUuid(id)) return forwardUpstream(notFoundResponse())
  if (!isUuid(courtesyId)) return forwardUpstream(courtesyNotFoundResponse())
  return forwardUpstream(await cancelInstitutionCourtesy(id, courtesyId))
}
