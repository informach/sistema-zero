import type { HistoryIdentityInspection } from '@sistemazero/core/learning-identity'
import { and, eq, type SQL, sql } from 'drizzle-orm'
import {
  type ConversationHistoryCase,
  type ConversationHistoryCaseMessage,
  type ConversationHistoryCaseQuery,
  ConversationHistoryCaseQuerySchema,
  type ConversationHistoryCaseThread,
} from '../../../domain/conversations/conversation-history-case'
import { HistoryClassificationConflictError } from '../../../domain/conversations/conversation-history-classification'
import { captureHistoryIdentitySource } from '../../../domain/conversations/history-identity-source'
import type { ConversationHistoryCaseReader } from '../../../domain/ports/conversation-history-case-reader.port'
import { readConversationAdultErasure } from './conversation-adult-erasure-record'
import { conversationHistoryClassificationView } from './conversation-history-classification.repository'
import { withConversationHistoryAuthority } from './conversation-history-context'
import { readConversationHistoryImport } from './conversation-history-import-record'
import { readConversationHistoryPlan } from './conversation-history-plan.repository'
import { legacyConversationHashSql } from './conversation-history-source'
import type { Database } from './db'
import {
  conversationHistoryClassifications as decisions,
  conversationHistoryClassificationHeads as heads,
  learningConversations,
  teacherMessages,
  teacherThreads,
} from './schema'

const instant = (column: SQL) => sql`to_char(${column},'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`

/** Read-only source examination; never marks messages read, materializes or chooses namespace. */
export class DrizzleConversationHistoryCaseReader implements ConversationHistoryCaseReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async read(
    input: HistoryIdentityInspection,
    queryInput: ConversationHistoryCaseQuery,
  ): Promise<ConversationHistoryCase> {
    const query = ConversationHistoryCaseQuerySchema.parse(queryInput),
      source = captureHistoryIdentitySource(
        input,
        { actor: input.request.actor, ids: [query.subjectId] },
        this.clock,
      ),
      inspection = source.inspection
    return withConversationHistoryAuthority(
      this.db,
      inspection.operator,
      this.clock,
      false,
      async (tx) => {
        const plan = await readConversationHistoryPlan(tx, query.planId),
          candidate = plan.candidates.find((row) => row.id === query.conversationId)
        if (
          !candidate ||
          candidate.subjectId !== query.subjectId ||
          plan.sourceHash !== query.expectedPlanHash ||
          candidate.sourceHash !== query.expectedSourceHash
        )
          throw new HistoryClassificationConflictError()
        const reference = {
            planId: plan.id,
            conversationId: query.conversationId,
            capturedSourceHash: candidate.sourceHash,
          },
          [actual] = await tx.execute<{
            sourceHash: string
            thread: ConversationHistoryCaseThread
          }>(sql`
          select ${legacyConversationHashSql()} as "sourceHash",
          jsonb_build_object('id',legacy.id,'subjectId',legacy.user_id,'historicalAccountId',legacy.account_id,
            'audience',legacy.audience,'contextType',legacy.context_type,'contextRef',legacy.context_ref,
            'broadcastId',legacy.broadcast_id,'workflowStatus',legacy.workflow_status,'courseId',legacy.course_id,
            'lessonId',legacy.lesson_id,'title',legacy.title,'createdAt',${instant(sql`legacy.created_at`)},
            'lastMessageAt',${instant(sql`legacy.last_message_at`)},'studentLastReadAt',${instant(sql`legacy.student_last_read_at`)},
            'teacherLastReadAt',${instant(sql`legacy.teacher_last_read_at`)}) as thread
          from ${teacherThreads} legacy where legacy.id=${query.conversationId}::uuid`)
        source.assertCurrent()
        const erasure = await readConversationAdultErasure(tx, query.conversationId)
        if (erasure) {
          const [current] = await tx
            .select({ id: learningConversations.id })
            .from(learningConversations)
            .where(eq(learningConversations.id, query.conversationId))
          if (
            actual ||
            current ||
            !erasure.legacy ||
            erasure.targetAccountId !== query.subjectId ||
            erasure.legacy.sourceHash !== candidate.sourceHash
          )
            throw new HistoryClassificationConflictError()
          const receipt = await readConversationHistoryImport(
            tx,
            erasure.legacy.importId,
            this.clock,
            'snapshot',
          )
          if (!receipt?.erased) throw new HistoryClassificationConflictError()
          source.assertCurrent()
          return {
            ...reference,
            state: 'erased' as const,
            currentSourceHash: null,
            erasure: { operationId: erasure.operationId, purgedAt: erasure.purgedAt },
          }
        }
        if (!actual) return { ...reference, state: 'missing' as const, currentSourceHash: null }
        if (actual.sourceHash !== candidate.sourceHash)
          return { ...reference, state: 'changed' as const, currentSourceHash: actual.sourceHash }
        if (actual.thread.subjectId !== candidate.subjectId)
          throw new HistoryClassificationConflictError()
        if (query.after) {
          const [cursor] = await tx.execute<{ id: string }>(sql`select id from ${teacherMessages}
          where thread_id=${query.conversationId}::uuid and id=${query.after.id}::uuid and created_at=${query.after.createdAt}::timestamptz`)
          if (!cursor) throw new HistoryClassificationConflictError()
        }
        const rows = await tx.execute<ConversationHistoryCaseMessage & Record<string, unknown>>(sql`
          select id,author_role as "authorRole",author_id as "authorId",author_name as "authorName",body,spoken,
            help_context as "helpContext",${instant(sql`created_at`)} as "createdAt"
          from ${teacherMessages} where thread_id=${query.conversationId}::uuid
            ${query.after ? sql`and (created_at,id)>(${query.after.createdAt}::timestamptz,${query.after.id}::uuid)` : sql``}
          order by created_at,id limit ${query.limit + 1}`),
          messages = Array.from(rows).slice(0, query.limit),
          last = messages[messages.length - 1],
          [review] = await tx
            .select({ decision: decisions })
            .from(heads)
            .innerJoin(
              decisions,
              and(
                eq(decisions.id, heads.classificationId),
                eq(decisions.planId, heads.planId),
                eq(decisions.conversationId, heads.conversationId),
              ),
            )
            .where(eq(heads.conversationId, query.conversationId)),
          record = inspection.records[0]
        if (!record) throw new HistoryClassificationConflictError()
        const result: ConversationHistoryCase = {
          ...reference,
          state: 'current',
          currentSourceHash: actual.sourceHash,
          thread: actual.thread,
          messages,
          messageCount: candidate.messageCount,
          staffReadCount: candidate.staffReadCount,
          after: last ? { id: last.id, createdAt: last.createdAt } : (query.after ?? null),
          done: rows.length <= query.limit,
          identity: { record, hash: inspection.snapshotHash },
          currentReview: review
            ? {
                classification: conversationHistoryClassificationView(review.decision),
                reason: review.decision.reason,
              }
            : null,
        }
        source.assertCurrent()
        return result
      },
    )
  }
}
