import 'server-only'
import {
  ConversationReadReceiptSchema,
  ConversationReceiptSchema,
  ConversationRecipientPageSchema,
  type ConversationView,
  type TeamConversationPage,
  TeamConversationPageSchema,
} from '@sistemazero/core/conversations'
import type { LearningSubject } from '@sistemazero/core/learning-identity'
import { type GatewayResponse, gatewayFetch } from '@/server/gateway'

const enc = encodeURIComponent
const unavailable = (message = 'Não foi possível carregar os recados.'): GatewayResponse => ({
  status: 502,
  body: { error: { code: 'UPSTREAM_ERROR', message } },
})
export interface ListTeacherThreadsParams {
  workflowStatus?: string
  audience?: string
  context?: string
  courseId?: string
  unread?: boolean
  subject?: LearningSubject
  subjects?: LearningSubject[]
  subjectId?: string
  limit?: number
  before?: string
}
export function listTeacherThreads(
  p: ListTeacherThreadsParams,
): Promise<GatewayResponse<TeamConversationPage>> {
  return gatewayFetch('/members/admin/teacher-threads', {
    query: {
      audience: p.audience,
      context: p.context,
      workflowStatus: p.workflowStatus,
      courseId: p.courseId,
      unread: p.unread ? 'true' : undefined,
      subject: p.subject ? JSON.stringify(p.subject) : undefined,
      subjects: p.subjects ? JSON.stringify(p.subjects) : undefined,
      subjectId: p.subjectId,
      limit: p.limit,
      before: p.before,
    },
  })
}
export async function listConversationRecipients(q: string, after?: string) {
  const result = await gatewayFetch('/members/admin/teacher-threads/recipients', {
    query: { q, after, limit: 50 },
  })
  if (result.status !== 200) return result
  const parsed = ConversationRecipientPageSchema.safeParse(result.body)
  return parsed.success
    ? { ...result, body: parsed.data }
    : unavailable('Não foi possível conferir os destinatários.')
}
export function getTeacherThreadsUnreadCount(
  audience?: string,
): Promise<GatewayResponse<{ count: number }>> {
  return gatewayFetch('/members/admin/teacher-threads/unread-count', { query: { audience } })
}
export function getTeacherThread(
  id: string,
  before?: string,
): Promise<GatewayResponse<ConversationView>> {
  return gatewayFetch(`/members/admin/teacher-threads/${enc(id)}`, { query: { before } })
}
export function readConversationLearningReport(
  id: string,
  signal?: AbortSignal,
): Promise<GatewayResponse> {
  return gatewayFetch(`/members/admin/teacher-threads/${enc(id)}/learning-report`, { signal })
}
export function readConversationEvidence(id: string, beforeId?: string): Promise<GatewayResponse> {
  return gatewayFetch(`/members/admin/teacher-threads/${enc(id)}/learning-evidence`, {
    query: { beforeId },
  })
}
export function readConversationEvidenceDetail(
  id: string,
  evidenceId: string,
): Promise<GatewayResponse> {
  return gatewayFetch(
    `/members/admin/teacher-threads/${enc(id)}/learning-evidence/${enc(evidenceId)}`,
  )
}
export async function replyTeacherThread(
  conversationId: string,
  body: unknown,
): Promise<GatewayResponse> {
  const result = await gatewayFetch(
    `/members/admin/teacher-threads/${enc(conversationId)}/messages`,
    { method: 'POST', body },
  )
  if (result.status !== 200) return result
  const receipt = ConversationReceiptSchema.safeParse(result.body)
  if (!receipt.success || receipt.data.conversationId !== conversationId)
    return unavailable('Não foi possível confirmar o recado.')
  return getTeacherThread(conversationId)
}
export function markTeacherThreadRead(id: string): Promise<GatewayResponse> {
  return gatewayFetch(`/members/admin/teacher-threads/${enc(id)}/read`, { method: 'POST' })
}
export function getSubmissionConversationTarget(
  userId: string,
  blockId: string,
): Promise<GatewayResponse> {
  return gatewayFetch('/members/admin/teacher-threads/submission-target', {
    query: { userId, blockId },
  })
}
export async function postSubmissionConversation(body: unknown): Promise<GatewayResponse> {
  const result = await gatewayFetch('/members/admin/teacher-threads/submission-messages', {
    method: 'POST',
    body,
  })
  if (result.status !== 200) return result
  const receipt = ConversationReceiptSchema.safeParse(result.body)
  return receipt.success
    ? getTeacherThread(receipt.data.conversationId)
    : unavailable('Não foi possível confirmar o recado.')
}

/** Marks only the persisted sequence actually observed per page. Newer messages remain unread. */
export async function markAllTeacherThreadsRead(
  scope: ListTeacherThreadsParams,
): Promise<GatewayResponse> {
  let before: string | undefined,
    updated = 0
  const seen = new Set<string>()
  for (;;) {
    const page = await listTeacherThreads({ ...scope, unread: true, limit: 50, before })
    if (page.status !== 200) return page
    const parsed = TeamConversationPageSchema.safeParse(page.body)
    if (!parsed.success) return unavailable()
    for (const audience of ['kids', 'adult'] as const) {
      const items = parsed.data.threads
        .filter((row) => row.audience === audience)
        .map((row) => ({
          subject: row.subject,
          conversationId: row.id,
          throughSequence: row.lastMessageSequence,
        }))
      if (!items.length) continue
      const result = await gatewayFetch('/members/admin/teacher-threads/read-all', {
        method: 'POST',
        body: { audience, items },
      })
      if (result.status !== 200)
        return {
          status: result.status,
          body: {
            error: {
              code: 'READ_BATCH_INCOMPLETE',
              message:
                'Não foi possível concluir a leitura. Os recados já confirmados continuam lidos; tente novamente.',
            },
            updated,
          },
        }
      const response = ConversationReadReceiptSchema.safeParse(result.body)
      if (
        !response.success ||
        response.data.conversations.length !== items.length ||
        response.data.conversations.some(
          (row) =>
            !items.some(
              (item) => item.conversationId === row.id && row.readSequence >= item.throughSequence,
            ),
        )
      )
        return unavailable()
      updated += response.data.conversations.filter((row) => row.changed).length
    }
    const cursor = parsed.data.nextCursor
    if (cursor === null) return { status: 200, body: { updated } }
    if (seen.has(cursor)) return unavailable('A paginação dos recados não avançou.')
    seen.add(cursor)
    before = cursor
  }
}
