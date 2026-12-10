import { updateBandTools } from '@/server/band-authoring'
import { forwardUpstream } from '@/server/forward'

type Ctx = { params: Promise<{ band: string }> }

/** Trilhas por faixa (U4): as ferramentas que a faixa libera. */
export async function PUT(request: Request, { params }: Ctx) {
  const { band } = await params
  return forwardUpstream(await updateBandTools(band, await request.json().catch(() => null)))
}
