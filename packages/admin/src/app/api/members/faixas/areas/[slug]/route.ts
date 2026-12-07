import { updateLearningArea } from '@/server/band-authoring'
import { forwardUpstream } from '@/server/forward'

type Ctx = { params: Promise<{ slug: string }> }

/** Trilhas por faixa (U4): editar ou arquivar uma área. */
export async function PATCH(request: Request, { params }: Ctx) {
  const { slug } = await params
  return forwardUpstream(await updateLearningArea(slug, await request.json().catch(() => null)))
}
