import { forwardUpstream } from '@/server/forward'
import { previewLearningHistoryPlan } from '@/server/learning-history'

export const dynamic = 'force-dynamic'
export async function GET(_: Request, context: { params: Promise<{ planId: string }> }) {
  const { planId } = await context.params
  const result = forwardUpstream(await previewLearningHistoryPlan(planId))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
