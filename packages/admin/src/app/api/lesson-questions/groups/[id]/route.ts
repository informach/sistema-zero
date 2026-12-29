import { forwardUpstream } from '@/server/forward'
import { updateLessonQuestionGroup } from '@/server/lesson-questions'

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const body = await request.json().catch(() => null)
  const result = forwardUpstream(await updateLessonQuestionGroup(id, body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
