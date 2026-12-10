import { activityLearning } from '@/server/activity-learning'
export function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return activityLearning.guardian.GET(request, {
    params: params.then(({ id }) => ({ profileId: id })),
  })
}
