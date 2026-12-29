import { getBandToolsHistory } from '@/server/band-authoring'
import { forwardUpstream } from '@/server/forward'

export async function GET(_request: Request, { params }: { params: Promise<{ band: string }> }) {
  const { band } = await params
  return forwardUpstream(await getBandToolsHistory(band))
}
