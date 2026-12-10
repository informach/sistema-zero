import { createBandTrack, getBandTrackMatrix } from '@/server/band-authoring'
import { forwardUpstream } from '@/server/forward'

/** Trilhas por faixa (U4): a matriz das trilhas (área × faixa) e criar uma trilha. */
export async function GET() {
  return forwardUpstream(await getBandTrackMatrix())
}
export async function POST(request: Request) {
  return forwardUpstream(await createBandTrack(await request.json().catch(() => null)))
}
