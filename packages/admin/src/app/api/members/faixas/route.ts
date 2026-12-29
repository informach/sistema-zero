import { getAgeBands } from '@/server/band-authoring'
import { forwardUpstream } from '@/server/forward'

/** Trilhas por faixa (U4): as faixas (o que a autoria editou) e as áreas. */
export async function GET() {
  return forwardUpstream(await getAgeBands())
}
