import { forwardUpstream } from '@/server/forward'
import { decideLessonQuestionGroup } from '@/server/lesson-questions'

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const body = await request.json().catch(() => null)
  const result = forwardUpstream(await decideLessonQuestionGroup(id, body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
