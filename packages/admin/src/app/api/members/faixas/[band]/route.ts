import { updateAgeBand } from '@/server/band-authoring'
import { forwardUpstream } from '@/server/forward'

type Ctx = { params: Promise<{ band: string }> }

/** Trilhas por faixa (U4): editar uma faixa (nome, cor, frase, anos escolares e guia). */
export async function PATCH(request: Request, { params }: Ctx) {
  const { band } = await params
  return forwardUpstream(await updateAgeBand(band, await request.json().catch(() => null)))
}
