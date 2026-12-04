import { forwardUpstream } from '@/server/forward'
import { ensureLessonQuestionItem } from '@/server/lesson-questions'

/** Cria de novo o item da Publicação de uma decisão (quando ele não saiu na hora). */
export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const result = forwardUpstream(await ensureLessonQuestionItem(id))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
