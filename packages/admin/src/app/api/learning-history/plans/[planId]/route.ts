import { forwardUpstream } from '@/server/forward'
import { getLearningHistoryPlan } from '@/server/learning-history'

export const dynamic = 'force-dynamic'
export async function GET(_: Request, context: { params: Promise<{ planId: string }> }) {
  const { planId } = await context.params
  const result = forwardUpstream(await getLearningHistoryPlan(planId))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
