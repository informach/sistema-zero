import { forwardUpstream } from '@/server/forward'
import { createLessonQuestionGroup } from '@/server/lesson-questions'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const result = forwardUpstream(await createLessonQuestionGroup(body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
