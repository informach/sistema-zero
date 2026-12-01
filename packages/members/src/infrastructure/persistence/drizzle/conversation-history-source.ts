import { sql } from 'drizzle-orm'
import type { ConversationHistoryCandidate } from '../../../domain/conversations/conversation-history'
import type { ConversationHistoryTransaction } from './conversation-history-context'
import { teacherMessages, teacherThreadStaffReads, teacherThreads } from './schema'

/** SQL alias legacy is bound by the caller. Full historical source, never a JS timestamp round-trip. */
export function legacyConversationDocumentSql() {
  return sql`jsonb_build_object(
    'thread', to_jsonb(legacy),
    'messages', coalesce((select jsonb_agg(to_jsonb(m) order by m.created_at,m.id) from ${teacherMessages} m where m.thread_id=legacy.id),'[]'::jsonb),
    'staffReads', coalesce((select jsonb_agg(to_jsonb(r) order by r.staff_user_id) from ${teacherThreadStaffReads} r where r.thread_id=legacy.id),'[]'::jsonb)
  )`
}
export function legacyConversationHashSql() {
  return sql`encode(sha256(convert_to(${legacyConversationDocumentSql()}::text,'UTF8')),'hex')`
}

/** One SQL statement/snapshot for complete source hashes; caller owns timezone and administrative window. */
export async function readConversationHistorySource(
  tx: ConversationHistoryTransaction,
  input: {
    after: string | null
    upperBound?: string
    limit: number
  },
): Promise<ConversationHistoryCandidate[]> {
  const rows = await tx.execute<ConversationHistoryCandidate & Record<string, unknown>>(sql`
    select legacy.id, legacy.user_id as "subjectId", legacy.account_id as "historicalAccountId", legacy.audience,
      (select count(*)::int from ${teacherMessages} m where m.thread_id=legacy.id) as "messageCount",
      (select count(*)::int from ${teacherThreadStaffReads} r where r.thread_id=legacy.id) as "staffReadCount",
      ${legacyConversationHashSql()} as "sourceHash"
    from ${teacherThreads} legacy
    where true ${input.after ? sql`and legacy.id > ${input.after}::uuid` : sql``}
      ${input.upperBound ? sql`and legacy.id <= ${input.upperBound}::uuid` : sql``}
    order by legacy.id limit ${input.limit}`)
  return Array.from(rows).map((row) => ({
    id: row.id,
    subjectId: row.subjectId,
    historicalAccountId: row.historicalAccountId,
    audience: row.audience,
    sourceHash: row.sourceHash,
    messageCount: row.messageCount,
    staffReadCount: row.staffReadCount,
  }))
}
