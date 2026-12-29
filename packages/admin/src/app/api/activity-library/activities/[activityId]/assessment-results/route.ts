import { getActivityAssessmentResults, privateResponse } from '@/server/activity-library'

export const dynamic = 'force-dynamic'
type Context = { params: Promise<{ activityId: string }> }
export async function GET(_: Request, context: Context) {
  const { activityId } = await context.params
  return privateResponse(await getActivityAssessmentResults(activityId))
}
