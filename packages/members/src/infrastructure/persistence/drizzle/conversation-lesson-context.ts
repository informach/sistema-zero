import { and, eq, inArray, sql } from 'drizzle-orm'
import type { GuardianConversationHeader } from '../../../domain/ports/guardian-conversation-reader.port'
import type { Database } from './db'
import {
  courses,
  learningConversations,
  lessons,
  learningConversationMessages as messages,
  modules,
} from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
type ConversationRow = typeof learningConversations.$inferSelect

/** "aula 3": a posição da aula no curso (1 = a primeira), a mesma régua das outras telas. */
export const lessonLabelOf = (position: number) => `aula ${position}`

/**
 * Mesa da família, lote 6: o rótulo "aula N" e o título de cada aula. A posição conta as aulas
 * publicadas do curso pela ordem dos módulos e, dentro deles, das aulas (a régua da
 * `band-authoring.repository`). Aula fora do ar (rascunho ou arquivada) fica sem rótulo.
 */
export async function readLessonLabels(
  tx: Transaction,
  lessonIds: readonly (string | null | undefined)[],
): Promise<Map<string, { label: string | null; title: string }>> {
  const ids = [...new Set(lessonIds.filter((id): id is string => Boolean(id)))]
  if (ids.length === 0) return new Map()
  const rows = await tx
    .select({
      id: lessons.id,
      title: lessons.title,
      live: sql<boolean>`(${lessons.isPublished} and ${lessons.archivedAt} is null and ${modules.archivedAt} is null)`,
      position: sql<number>`(
        select count(*)::int from ${lessons} l2
        join ${modules} m2 on m2.id = l2.module_id
        where l2.course_id = ${lessons.courseId}
          and l2.is_published and l2.archived_at is null and m2.archived_at is null
          and (m2.sort_order, l2.sort_order, l2.id) <= (${modules.sortOrder}, ${lessons.sortOrder}, ${lessons.id}))`,
    })
    .from(lessons)
    .innerJoin(modules, eq(modules.id, lessons.moduleId))
    .where(inArray(lessons.id, ids))
  return new Map(
    rows.map((row) => [
      row.id,
      {
        label: row.live && row.position > 0 ? lessonLabelOf(row.position) : null,
        title: row.title,
      },
    ]),
  )
}

export type GuardianConversationContext = {
  lastMessageSequence: number
  lastMessagePreview: string | null
  lastMessageRole: 'teacher' | 'student' | null
  courseTitle: string | null
  lessonId: string | null
  lessonLabel: string | null
  teamReplied: boolean
}

/**
 * O resumo da conversa da criança para o responsável (Mesa da família, lote 6): a prévia da
 * última mensagem (os 140 primeiros caracteres, a regra do resumo do adulto), quem a escreveu, o
 * curso, a aula e se a equipe já respondeu. Quem chama já qualificou as conversas.
 */
export async function readGuardianConversationContext(
  tx: Transaction,
  rows: readonly ConversationRow[],
): Promise<Map<string, GuardianConversationContext>> {
  if (rows.length === 0) return new Map()
  const ids = rows.map((row) => row.id)
  const courseIds = [...new Set(rows.flatMap((row) => (row.courseId ? [row.courseId] : [])))]
  // Uma consulta por vez: a transação é uma conexão só.
  const last = await tx
    .select({
      conversationId: messages.conversationId,
      sequence: messages.sequence,
      preview: sql<string>`left(${messages.body},140)`,
      role: messages.authorRole,
    })
    .from(messages)
    .innerJoin(
      learningConversations,
      and(
        eq(learningConversations.id, messages.conversationId),
        eq(learningConversations.lastMessageSequence, messages.sequence),
      ),
    )
    .where(inArray(messages.conversationId, ids))
  const replied = await tx
    .selectDistinct({ conversationId: messages.conversationId })
    .from(messages)
    .where(and(inArray(messages.conversationId, ids), eq(messages.authorRole, 'teacher')))
  const titles = courseIds.length
    ? await tx
        .select({ id: courses.id, title: courses.title })
        .from(courses)
        .where(inArray(courses.id, courseIds))
    : []
  const labels = await readLessonLabels(
    tx,
    rows.map((row) => row.lessonId),
  )
  const lastOf = new Map(last.map((row) => [row.conversationId, row]))
  const team = new Set(replied.map((row) => row.conversationId))
  const titleOf = new Map(titles.map((row) => [row.id, row.title]))
  return new Map(
    rows.map((row) => {
      const message = lastOf.get(row.id)
      return [
        row.id,
        {
          lastMessageSequence: row.lastMessageSequence,
          lastMessagePreview: message?.preview ?? null,
          lastMessageRole: message ? (message.role as 'teacher' | 'student') : null,
          courseTitle: row.courseId ? (titleOf.get(row.courseId) ?? null) : null,
          lessonId: row.lessonId,
          lessonLabel: row.lessonId ? (labels.get(row.lessonId)?.label ?? null) : null,
          teamReplied: team.has(row.id),
        },
      ]
    }),
  )
}

export const guardianConversationHeader = (
  row: ConversationRow,
  context?: GuardianConversationContext,
): GuardianConversationHeader => ({
  id: row.id,
  title: row.title,
  contextType: row.contextType,
  workflowStatus: row.workflowStatus,
  lastMessageAt: row.lastMessageAt,
  createdAt: row.createdAt,
  ...(context ?? {}),
})
