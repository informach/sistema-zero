import { createLearningArea } from '@/server/band-authoring'
import { forwardUpstream } from '@/server/forward'

/** Trilhas por faixa (U4): criar uma área. */
export async function POST(request: Request) {
  return forwardUpstream(await createLearningArea(await request.json().catch(() => null)))
}
