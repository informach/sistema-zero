import { getBandTools } from '@/server/band-authoring'
import { forwardUpstream } from '@/server/forward'

/** Trilhas por faixa (U4): as ferramentas de cada faixa (a política em vigor). */
export async function GET() {
  return forwardUpstream(await getBandTools())
}
