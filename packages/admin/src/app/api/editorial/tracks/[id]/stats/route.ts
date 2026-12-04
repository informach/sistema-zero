import { editorialTrackStats } from '@/server/editorial'
import { forwardUpstream } from '@/server/forward'

export const dynamic = 'force-dynamic'

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const result = forwardUpstream(await editorialTrackStats(id))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
