import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import { and, desc, eq, sql } from 'drizzle-orm'
import { SystemTeamBroadcastConflictError } from '../../../domain/conversations/system-team-broadcast'
import {
  type SystemTeamBroadcastCounts,
  type SystemTeamBroadcastListQuery,
  SystemTeamBroadcastListQuerySchema,
  type SystemTeamBroadcastRecipientsQuery,
  SystemTeamBroadcastRecipientsQuerySchema,
  type SystemTeamBroadcastRecipientView,
} from '../../../domain/conversations/system-team-broadcast-query'
import type { Database } from './db'
import {
  systemTeamBroadcasts as broadcasts,
  systemTeamBroadcastRecipients as recipients,
} from './schema'
import {
  broadcastReadJoins,
  broadcastWasRead,
  emptyBroadcastCounts,
  readBroadcastCounts,
} from './system-team-broadcast-counts'
import {
  broadcastManifest,
  readBroadcast,
  validateBroadcastRecord,
} from './system-team-broadcast-record'
import { withSystemTeamConversationRead } from './system-team-conversation-context'

const timestamps = {
  createdAt: sql<string>`to_char(${broadcasts.createdAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
  confirmedAt: sql<
    string | null
  >`to_char(${broadcasts.confirmedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
  cancelledAt: sql<
    string | null
  >`to_char(${broadcasts.cancelledAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
}
function summary(
  row: typeof broadcasts.$inferSelect,
  at: { createdAt: string; confirmedAt: string | null; cancelledAt: string | null },
  counts: SystemTeamBroadcastCounts,
  staffId: string,
) {
  validateBroadcastRecord(row)
  return {
    id: row.id,
    authorId: row.actorId,
    authorName: row.command.authorName,
    title: row.command.title,
    audience: row.command.audience,
    state: row.state,
    ...at,
    ...counts,
    isAuthor: row.actorId === staffId,
    preparation: {
      expectedRecipients: row.command.selection?.profileIds.length ?? null,
      complete:
        !!row.command.selection && row.command.selection.profileIds.length === counts.recipients,
    },
  }
}

export class DrizzleSystemTeamBroadcastReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async list(proof: ResolvedStaffConversationAuthorization, input: SystemTeamBroadcastListQuery) {
    const query = SystemTeamBroadcastListQuerySchema.parse(input)
    return withSystemTeamConversationRead(this.db, proof, this.clock, async (tx, staffId) => {
      const rows = await tx
          .select({ row: broadcasts, ...timestamps })
          .from(broadcasts)
          .where(
            and(
              eq(broadcasts.state, query.state),
              sql`(${broadcasts.actorId}=${staffId}::uuid or ${broadcasts.confirmedAt} is not null)`,
              query.before
                ? sql`(${broadcasts.createdAt}<${query.before.createdAt}::timestamptz or (${broadcasts.createdAt}=${query.before.createdAt}::timestamptz and ${broadcasts.id}<${query.before.id}::uuid))`
                : undefined,
            ),
          )
          .orderBy(desc(broadcasts.createdAt), desc(broadcasts.id))
          .limit(query.limit + 1),
        page = rows.slice(0, query.limit),
        counts = await readBroadcastCounts(
          tx,
          page.map((item) => item.row.id),
        ),
        items = page.map(({ row, ...at }) =>
          summary(row, at, counts.get(row.id) ?? emptyBroadcastCounts, staffId),
        ),
        last = items.at(-1)
      return {
        items,
        nextCursor:
          rows.length > query.limit && last ? { createdAt: last.createdAt, id: last.id } : null,
      }
    })
  }
  async detail(
    proof: ResolvedStaffConversationAuthorization,
    idInput: string,
    input: SystemTeamBroadcastRecipientsQuery,
  ) {
    const id = IdentityUuidSchema.parse(idInput),
      query = SystemTeamBroadcastRecipientsQuerySchema.parse(input)
    return withSystemTeamConversationRead(this.db, proof, this.clock, async (tx, staffId) => {
      const row = await readBroadcast(tx, id, false)
      if (row.actorId !== staffId && !row.confirmedAt) throw new SystemTeamBroadcastConflictError()
      const [at] = await tx.select(timestamps).from(broadcasts).where(eq(broadcasts.id, id))
      if (!at) throw new SystemTeamBroadcastConflictError()
      const counts = await readBroadcastCounts(tx, [id]),
        manifest = await broadcastManifest(tx, row),
        statusFilter = query.status ? sql`and r.status=${query.status}` : sql``,
        [total] = await tx.execute<{ count: number }>(
          sql`select count(*)::int as count from ${recipients} r where r.broadcast_id=${id}::uuid ${statusFilter}`,
        ),
        selected = await tx.execute<{
          profileId: string
          displayName: string
          conversationId: string
          status: SystemTeamBroadcastRecipientView['status']
          cancellationReason: SystemTeamBroadcastRecipientView['cancellationReason']
          read: boolean
        }>(sql`
          select r.profile_id as "profileId",r.display_name as "displayName",r.conversation_id as "conversationId",
            r.status,r.cancellation_reason as "cancellationReason",coalesce(${broadcastWasRead},false) as read
          from ${recipients} r ${broadcastReadJoins} where r.broadcast_id=${id}::uuid ${statusFilter}
            ${query.after ? sql`and r.profile_id>${query.after}::uuid` : sql``}
          order by r.profile_id limit ${query.limit + 1}`),
        items: SystemTeamBroadcastRecipientView[] = selected
          .slice(0, query.limit)
          .map(({ profileId, ...item }) => ({
            subject: { kind: 'learner_profile', profileId },
            ...item,
          })),
        last = items.at(-1)
      if (!total) throw new SystemTeamBroadcastConflictError()
      return {
        ...summary(row, at, counts.get(id) ?? emptyBroadcastCounts, staffId),
        body: row.command.body,
        manifestHash: manifest.hash,
        items,
        matchingRecipients: total.count,
        nextCursor: selected.length > query.limit && last ? last.subject.profileId : null,
      }
    })
  }
}
