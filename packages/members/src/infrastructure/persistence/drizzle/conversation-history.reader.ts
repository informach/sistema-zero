import { ForbiddenError } from '@sistemazero/core/http'
import { TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import { eq, sql } from 'drizzle-orm'
import {
  type ConversationHistoryCandidate,
  type ConversationHistoryPage,
  type ConversationHistoryQuery,
  ConversationHistoryQuerySchema,
} from '../../../domain/conversations/conversation-history'
import {
  captureStaffConversationWindow,
  StaffConversationAuthorityUnavailableError,
} from '../../../domain/conversations/staff-conversation-authorization'
import type { ConversationHistoryReader } from '../../../domain/ports/conversation-history-reader.port'
import type { Database } from './db'
import {
  accountDeletionFences,
  teacherMessages,
  teacherThreadStaffReads,
  teacherThreads,
} from './schema'
import { transientSqlFailure } from './transient-sql-failure'

/** Prepared internal conference: role/session is real, source remains untouched and unclassified. */
export class DrizzleConversationHistoryReader implements ConversationHistoryReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async preview(
    input: ResolvedStaffConversationAuthorization,
    queryInput: ConversationHistoryQuery,
  ): Promise<ConversationHistoryPage> {
    const current = captureStaffConversationWindow(input, 'manage', this.clock),
      query = ConversationHistoryQuerySchema.parse(queryInput),
      actor = current.authorization.request.actor.userId
    if (!(TEAM_ADMIN_ROLES as readonly string[]).includes(current.authorization.role))
      throw new ForbiddenError('Esta conferência exige uma conta administrativa ativa.')
    try {
      return await this.db.transaction(
        async (tx) => {
          const remaining = Math.max(1, current.deadline - current.assertCurrent())
          await tx.execute(sql`select set_config('statement_timeout', ${`${remaining}ms`}, true)`)
          await tx.execute(sql`set local time zone 'UTC'`)
          const [fence] = await tx
            .select({ id: accountDeletionFences.accountId })
            .from(accountDeletionFences)
            .where(eq(accountDeletionFences.accountId, actor))
          if (fence) throw new ForbiddenError('Esta conta foi excluída.')
          const [bound] =
            query.kind === 'start'
              ? await tx.execute<{ id: string }>(
                  sql`select id from ${teacherThreads} order by id desc limit 1`,
                )
              : [{ id: query.upperBound }]
          const upperBound = bound?.id ?? null,
            cursor = query.kind === 'continue' ? query.cursor : null
          if (upperBound === null) {
            current.assertCurrent()
            return {
              sourceVersion: 'teacher-conversations-v1' as const,
              upperBound: null,
              cursor: null,
              done: true,
              candidates: [],
            }
          }
          const rows = await tx.execute<ConversationHistoryCandidate & Record<string, unknown>>(sql`
          select legacy.id, legacy.user_id as "subjectId", legacy.account_id as "historicalAccountId", legacy.audience,
            (select count(*)::int from ${teacherMessages} m where m.thread_id=legacy.id) as "messageCount",
            (select count(*)::int from ${teacherThreadStaffReads} r where r.thread_id=legacy.id) as "staffReadCount",
            encode(sha256(convert_to(jsonb_build_object(
              'thread', to_jsonb(legacy),
              'messages', coalesce((select jsonb_agg(to_jsonb(m) order by m.created_at,m.id) from ${teacherMessages} m where m.thread_id=legacy.id),'[]'::jsonb),
              'staffReads', coalesce((select jsonb_agg(to_jsonb(r) order by r.staff_user_id) from ${teacherThreadStaffReads} r where r.thread_id=legacy.id),'[]'::jsonb)
            )::text,'UTF8')),'hex') as "sourceHash"
          from ${teacherThreads} legacy
          where legacy.id <= ${upperBound}::uuid ${cursor ? sql`and legacy.id > ${cursor}::uuid` : sql``}
          order by legacy.id limit ${query.limit + 1}`)
          const candidates = Array.from(rows)
              .slice(0, query.limit)
              .map((row) => ({
                id: row.id,
                subjectId: row.subjectId,
                historicalAccountId: row.historicalAccountId,
                audience: row.audience,
                sourceHash: row.sourceHash,
                messageCount: row.messageCount,
                staffReadCount: row.staffReadCount,
              })),
            last = candidates[candidates.length - 1]
          current.assertCurrent()
          return {
            sourceVersion: 'teacher-conversations-v1' as const,
            upperBound,
            cursor: last?.id ?? cursor,
            done: rows.length <= query.limit,
            candidates,
          }
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
    } catch (cause) {
      if (transientSqlFailure(cause)) throw new StaffConversationAuthorityUnavailableError()
      throw cause
    }
  }
}
