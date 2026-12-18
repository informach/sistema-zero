import { activityLearning } from '@/server/activity-learning'

/** A nota do responsável no item c da 2ª fase da OBMEP (10, 6, 2 ou 0). */
export function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string; attemptId: string; stepId: string }> },
) {
  return activityLearning.grade.PUT(request, {
    params: params.then(({ id, attemptId, stepId }) => ({ profileId: id, attemptId, stepId })),
  })
}
