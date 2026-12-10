import { getCourseBandMarkings, saveCourseBandMarkings } from '@/server/band-authoring'
import { forwardUpstream } from '@/server/forward'

type Ctx = { params: Promise<{ id: string }> }

/** Trilhas por faixa (U4): a faixa e as marcações do curso (área, BNCC e competências). */
export async function GET(_request: Request, { params }: Ctx) {
  const { id } = await params
  return forwardUpstream(await getCourseBandMarkings(id))
}
export async function PUT(request: Request, { params }: Ctx) {
  const { id } = await params
  return forwardUpstream(await saveCourseBandMarkings(id, await request.json().catch(() => null)))
}
