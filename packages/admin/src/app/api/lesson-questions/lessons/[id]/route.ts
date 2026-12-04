import { forwardUpstream } from '@/server/forward'
import { getLessonQuestions } from '@/server/lesson-questions'

export const dynamic = 'force-dynamic'

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const params = new URL(request.url).searchParams
  if ([...params.keys()].length !== new Set(params.keys()).size)
    return Response.json(
      {
        error: {
          code: 'LESSON_QUESTION_INPUT_INVALID',
          message: 'Parâmetros de página repetidos.',
        },
      },
      { status: 400, headers: { 'cache-control': 'private, no-store' } },
    )
  const result = forwardUpstream(await getLessonQuestions(id, Object.fromEntries(params)))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
