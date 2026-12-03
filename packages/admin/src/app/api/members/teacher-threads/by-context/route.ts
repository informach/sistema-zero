import { LearningSubjectSchema } from '@sistemazero/core/learning-identity'
import { NextResponse } from 'next/server'
import { forwardUpstream } from '@/server/forward'
import { getTeacherThreadByContext } from '@/server/members'

/**
 * Conversa da Entrega/Mural por CONTEXTO (o professor abre o histórico direto do
 * viewer). `{ thread: null }` = ainda não há conversa. O members valida a query.
 */
export async function GET(req: Request) {
  const url = new URL(req.url)
  let subject: unknown
  try {
    subject = JSON.parse(url.searchParams.get('subject') ?? 'null')
  } catch {
    subject = null
  }
  const parsed = LearningSubjectSchema.safeParse(subject)
  if (!parsed.success)
    return NextResponse.json(
      { error: { code: 'VALIDATION_ERROR', message: 'Selecione o contexto da conversa.' } },
      { status: 400 },
    )
  const { status, body } = await getTeacherThreadByContext({
    subject: parsed.data,
    contextType: url.searchParams.get('contextType') ?? '',
    contextRef: url.searchParams.get('contextRef') ?? '',
    before: url.searchParams.get('before') ?? undefined,
  })
  return forwardUpstream({ status, body })
}
