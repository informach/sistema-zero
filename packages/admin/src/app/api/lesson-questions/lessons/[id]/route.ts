import { forwardUpstream } from '@/server/forward'
import { getLessonQuestions } from '@/server/lesson-questions'

export const dynamic = 'force-dynamic'

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const result = forwardUpstream(await getLessonQuestions(id))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
