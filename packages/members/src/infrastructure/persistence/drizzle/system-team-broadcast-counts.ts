import { sql } from 'drizzle-orm'
import type { SystemTeamBroadcastCounts } from '../../../domain/conversations/system-team-broadcast-query'
import {
  learningConversationMessages,
  learningConversations,
  systemTeamBroadcastRecipients as recipients,
} from './schema'
import type { BroadcastTransaction } from './system-team-broadcast-record'

/** Same stable-message/namespace/sequence rule in preview, list, detail and recipient rows. */
export const broadcastReadJoins = sql`
  left join ${learningConversations} c on c.id=r.conversation_id
    and c.subject_kind='learner_profile' and c.subject_id=r.profile_id and c.audience='kids'
    and c.scope_key='profile' and c.broadcast_id=r.broadcast_id
  left join ${learningConversationMessages} m on m.id=r.message_id and m.conversation_id=c.id
    and m.sequence=1 and m.author_role='teacher'`
export const broadcastWasRead = sql<boolean>`(r.status='delivered' and c.student_read_sequence>=1 and m.id is not null)`
export const emptyBroadcastCounts: SystemTeamBroadcastCounts = Object.freeze({
  recipients: 0,
  pending: 0,
  delivered: 0,
  cancelled: 0,
  read: 0,
})
export async function readBroadcastCounts(tx: BroadcastTransaction, ids: string[]) {
  if (!ids.length) return new Map<string, SystemTeamBroadcastCounts>()
  const rows = await tx.execute<SystemTeamBroadcastCounts & { broadcastId: string }>(sql`
    select r.broadcast_id as "broadcastId",count(*)::int as recipients,
      count(*) filter(where r.status='pending')::int as pending,
      count(*) filter(where r.status='delivered')::int as delivered,
      count(*) filter(where r.status='cancelled')::int as cancelled,
      count(*) filter(where ${broadcastWasRead})::int as read
    from ${recipients} r ${broadcastReadJoins}
    where r.broadcast_id in (${sql.join(
      ids.map((id) => sql`${id}::uuid`),
      sql`,`,
    )}) group by r.broadcast_id`)
  return new Map(rows.map(({ broadcastId, ...counts }) => [broadcastId, counts]))
}
