import { getBandTrack, updateBandTrack } from '@/server/band-authoring'
import { forwardUpstream } from '@/server/forward'

type Ctx = { params: Promise<{ id: string }> }

/** Trilhas por faixa (U4): uma trilha e a mudança dela (publicar é mudar o estado). */
export async function GET(_request: Request, { params }: Ctx) {
  const { id } = await params
  return forwardUpstream(await getBandTrack(id))
}
export async function PATCH(request: Request, { params }: Ctx) {
  const { id } = await params
  return forwardUpstream(await updateBandTrack(id, await request.json().catch(() => null)))
}
