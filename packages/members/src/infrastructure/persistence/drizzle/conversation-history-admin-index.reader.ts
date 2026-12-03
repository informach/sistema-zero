import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import { asc, eq, gt } from 'drizzle-orm'
import {
  CONVERSATION_SOURCE,
  ConversationSourceUnavailableError,
} from '../../../domain/conversations/conversation-source-control'
import {
  type ConversationHistoryAdminIndexQuery,
  ConversationHistoryAdminIndexQuerySchema,
  type ConversationHistoryAdminIndexReader,
} from '../../../domain/ports/conversation-history-admin-index.port'
import { withConversationHistoryAuthority } from './conversation-history-context'
import type { Database } from './db'
import { conversationSourceControls, conversationHistoryPlans as plans } from './schema'

/** Discoverable durable captures, not message previews or an activation capability. */
export class DrizzleConversationHistoryAdminIndexReader
  implements ConversationHistoryAdminIndexReader
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  read(
    authority: ResolvedStaffConversationAuthorization,
    input: ConversationHistoryAdminIndexQuery,
  ) {
    const query = ConversationHistoryAdminIndexQuerySchema.parse(input)
    return withConversationHistoryAuthority(this.db, authority, this.clock, false, async (tx) => {
      const [source] = await tx
        .select()
        .from(conversationSourceControls)
        .where(eq(conversationSourceControls.source, CONVERSATION_SOURCE))
      if (!source) throw new ConversationSourceUnavailableError()
      const rows = await tx
        .select({
          id: plans.id,
          after: plans.afterId,
          upperBound: plans.upperBound,
          sourceHash: plans.sourceHash,
          itemCount: plans.itemCount,
          createdAt: plans.createdAt,
        })
        .from(plans)
        .where(query.afterId ? gt(plans.id, query.afterId) : undefined)
        .orderBy(asc(plans.id))
        .limit(query.limit + 1)
      const page = rows.slice(0, query.limit)
      return {
        source: { mode: source.mode, version: source.version, operationId: source.operationId },
        plans: page.map((plan) => ({ ...plan, createdAt: plan.createdAt.toISOString() })),
        nextCursor: rows.length > query.limit ? (page.at(-1)?.id ?? null) : null,
      }
    })
  }
}
