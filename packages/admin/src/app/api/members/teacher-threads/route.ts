import {
  ConversationReceiptSchema,
  TeamConversationPageSchema,
} from '@sistemazero/core/conversations'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { type LearningSubject, LearningSubjectSchema } from '@sistemazero/core/learning-identity'
import { NextResponse } from 'next/server'
import { parseLimit } from '@/lib/list-params'
import {
  hydrateConversationIdentities,
  resolveConversationQuery,
} from '@/server/conversation-identities'
import { forwardUpstream } from '@/server/forward'
import { postTeacherThread } from '@/server/members'
import { getTeacherThread, listTeacherThreads } from '@/server/teacher-threads'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url),
    exactId = searchParams.get('userId') ?? undefined,
    audience = searchParams.get('audience') || undefined
  if (exactId && !IdentityUuidSchema.safeParse(exactId).success)
    return NextResponse.json({ error: { code: 'VALIDATION_ERROR' } }, { status: 400 })
  let subject: LearningSubject | undefined
  if (searchParams.has('subject')) {
    try {
      subject = LearningSubjectSchema.parse(JSON.parse(searchParams.get('subject') ?? 'null'))
    } catch {
      return NextResponse.json({ error: { code: 'VALIDATION_ERROR' } }, { status: 400 })
    }
  }
  try {
    const { subjects, hint } = exactId
      ? { subjects: null, hint: undefined }
      : await resolveConversationQuery(searchParams.get('q') ?? undefined, audience)
    if (subjects?.length === 0)
      return NextResponse.json(
        { threads: [], total: 0, unreadCount: 0, nextCursor: null, hint },
        { headers: { 'cache-control': 'private, no-store' } },
      )
    const response = await listTeacherThreads({
      audience,
      context: searchParams.get('context') || undefined,
      workflowStatus: searchParams.get('workflowStatus') || undefined,
      courseId: searchParams.get('courseId') || undefined,
      unread: searchParams.get('unread') === 'true',
      subject,
      subjectId: exactId,
      subjects: subjects ?? undefined,
      limit: parseLimit(searchParams.get('limit')),
      before: searchParams.get('before') ?? undefined,
    })
    if (response.status !== 200) return forwardUpstream(response)
    const page = TeamConversationPageSchema.safeParse(response.body)
    if (!page.success)
      return NextResponse.json(
        { error: { code: 'UPSTREAM_ERROR', message: 'Não foi possível carregar os recados.' } },
        { status: 502 },
      )
    return NextResponse.json(
      { ...page.data, threads: await hydrateConversationIdentities(page.data.threads), hint },
      { headers: { 'cache-control': 'private, no-store' } },
    )
  } catch {
    return NextResponse.json(
      {
        error: {
          code: 'DIRECTORY_UNAVAILABLE',
          message: 'Não foi possível pesquisar os aprendizes agora. Tente novamente.',
        },
      },
      { status: 503 },
    )
  }
}
export async function POST(req: Request) {
  const response = await postTeacherThread(await req.json().catch(() => null))
  if (response.status !== 200) return forwardUpstream(response)
  const receipt = ConversationReceiptSchema.safeParse(response.body)
  if (!receipt.success)
    return NextResponse.json(
      { error: { code: 'UPSTREAM_ERROR', message: 'Não foi possível confirmar o recado.' } },
      { status: 502 },
    )
  return forwardUpstream(await getTeacherThread(receipt.data.conversationId))
}
