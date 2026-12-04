import { forwardUpstream } from '@/server/forward'
import { listLessonQuestionLessons } from '@/server/lesson-questions'

export const dynamic = 'force-dynamic'

/** Dúvidas das aulas: as aulas com perguntas, filtradas pelo público (`?publico=`). */
export async function GET(request: Request) {
  const publico = new URL(request.url).searchParams.get('publico')
  const audience = publico === 'kids' || publico === 'adult' ? publico : null
  const result = forwardUpstream(await listLessonQuestionLessons(audience))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
