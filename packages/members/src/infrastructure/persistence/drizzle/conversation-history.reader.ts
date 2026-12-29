import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import { sql } from 'drizzle-orm'
import {
  type ConversationHistoryPage,
  type ConversationHistoryQuery,
  ConversationHistoryQuerySchema,
} from '../../../domain/conversations/conversation-history'
import type { ConversationHistoryReader } from '../../../domain/ports/conversation-history-reader.port'
import { withConversationHistoryAuthority } from './conversation-history-context'
import { readConversationHistorySource } from './conversation-history-source'
import type { Database } from './db'
import { teacherThreads } from './schema'

/** Prepared internal conference: source remains untouched and unclassified. */
export class DrizzleConversationHistoryReader implements ConversationHistoryReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async preview(
    input: ResolvedStaffConversationAuthorization,
    queryInput: ConversationHistoryQuery,
  ): Promise<ConversationHistoryPage> {
    const query = ConversationHistoryQuerySchema.parse(queryInput)
    return withConversationHistoryAuthority(this.db, input, this.clock, false, async (tx) => {
      const [bound] =
        query.kind === 'start'
          ? await tx.execute<{ id: string }>(
              sql`select id from ${teacherThreads} order by id desc limit 1`,
            )
          : [{ id: query.upperBound }]
      const upperBound = bound?.id ?? null,
        cursor = query.kind === 'continue' ? query.cursor : null
      if (upperBound === null)
        return {
          sourceVersion: 'teacher-conversations-v1' as const,
          upperBound: null,
          cursor: null,
          done: true,
          candidates: [],
        }
      const rows = await readConversationHistorySource(tx, {
          after: cursor,
          upperBound,
          limit: query.limit + 1,
        }),
        candidates = rows.slice(0, query.limit),
        last = candidates[candidates.length - 1]
      return {
        sourceVersion: 'teacher-conversations-v1' as const,
        upperBound,
        cursor: last?.id ?? cursor,
        done: rows.length <= query.limit,
        candidates,
      }
    })
  }
}
