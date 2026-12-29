import { forwardUpstream } from '@/server/forward'
import { adjustScholarshipBudget } from '@/server/scholarships'

export async function PATCH(request: Request, context: { params: Promise<{ budgetId: string }> }) {
  const { budgetId } = await context.params
  const body = await request.json().catch(() => null)
  const result = forwardUpstream(await adjustScholarshipBudget(budgetId, body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
