import { sql } from 'drizzle-orm'
import { z } from 'zod'
import { ConversationHistoryBackupUnavailableError } from '../../../domain/conversations/conversation-history-backup'
import type { ConversationHistoryBackupRetention } from '../../../domain/ports/conversation-history-backup-retention.port'
import type { Database } from './db'
import { conversationHistoryBackups as backups } from './schema'

const batch = z.number().int().min(1).max(200)
/** Prepared internal retention worker. No user SID, source mutation or canonical-data deletion. */
export class DrizzleConversationHistoryBackupRetention
  implements ConversationHistoryBackupRetention
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async expire(limitInput: number) {
    const limit = batch.parse(limitInput),
      at = this.clock()
    if (!Number.isFinite(at.getTime())) throw new ConversationHistoryBackupUnavailableError()
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`select set_config('statement_timeout','2000ms',true)`)
      const rows = await tx.execute<{ id: string }>(sql`
        with eligible as materialized (
          select id from ${backups} where payload is not null and expires_at<=${at.toISOString()}::timestamptz
          order by expires_at,id limit ${limit} for update skip locked
        ) update ${backups} as backup set payload=NULL,purged_at=${at.toISOString()}::timestamptz,purge_reason='retention',purge_operation_id=NULL
          from eligible where backup.id=eligible.id returning backup.id`)
      return { purged: rows.length }
    })
  }
}
