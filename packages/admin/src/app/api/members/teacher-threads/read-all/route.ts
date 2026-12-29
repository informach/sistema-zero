import { NextResponse } from 'next/server'
import { z } from 'zod'
import { resolveConversationQuery } from '@/server/conversation-identities'
import { forwardUpstream } from '@/server/forward'
import { markAllTeacherThreadsRead } from '@/server/teacher-threads'

const scopeSchema = z
  .object({
    workflowStatus: z.enum(['waiting_teacher', 'waiting_student', 'resolved']).optional(),
    audience: z.enum(['kids', 'adult']).optional(),
    context: z
      .enum([
        'general',
        'studio_submission',
        'mural_publication',
        'lesson_section',
        'pinta_recovery',
        'workshop_occurrence',
      ])
      .optional(),
    courseId: z.uuid().optional(),
    userId: z.uuid().optional(),
    q: z.string().trim().max(200).optional(),
  })
  .strict()

/** "Marcar todas como lidas" (escopo opcional espelha os filtros da caixa). */
export async function POST(req: Request) {
  const parsed = scopeSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success)
    return NextResponse.json(
      { error: { code: 'VALIDATION_ERROR', message: 'Filtros inválidos.' } },
      { status: 400 },
    )
  const { userId, q, ...scope } = parsed.data
  try {
    const { subjects } = userId
      ? { subjects: null }
      : await resolveConversationQuery(q, scope.audience)
    if (subjects?.length === 0) return NextResponse.json({ updated: 0 })
    return forwardUpstream(
      await markAllTeacherThreadsRead({
        ...scope,
        subjectId: userId,
        subjects: subjects ?? undefined,
      }),
    )
  } catch {
    return NextResponse.json(
      {
        error: {
          code: 'DIRECTORY_UNAVAILABLE',
          message: 'Não foi possível pesquisar os aprendizes agora.',
        },
      },
      { status: 503 },
    )
  }
}
