import { unmarkMetricsExclusion } from '@/server/business-metrics'
import { forwardUpstream } from '@/server/forward'

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const result = forwardUpstream(await unmarkMetricsExclusion(id))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
