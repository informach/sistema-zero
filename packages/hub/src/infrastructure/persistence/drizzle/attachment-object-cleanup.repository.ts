import type { AttachmentObjectCleanupJob } from '@sistemazero/core/account-removal/learner'
import { sql } from 'drizzle-orm'
import type { Database } from './db'
import { attachmentObjectCleanups } from './learner-removal-peer.schema'

const LEASE_MS = 5 * 60_000
const MAX_BACKOFF_MS = 60 * 60_000

/**
 * A fila das chaves exatas de anexos de outras pessoas nos jogos da criança excluída. Pedir
 * arrenda por 5 minutos; concluir e falhar só valem para a tentativa arrendada.
 */
export class DrizzleAttachmentObjectCleanupRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async claim(): Promise<AttachmentObjectCleanupJob | null> {
    const now = this.clock()
    const [row] = await this.db.execute<{ storage_key: string; attempts: number }>(
      sql`update ${attachmentObjectCleanups} set attempts = attempts + 1, next_attempt_at = ${new Date(now.getTime() + LEASE_MS).toISOString()}::timestamptz
        where storage_key = (select storage_key from ${attachmentObjectCleanups} where delivered_at is null and next_attempt_at <= ${now.toISOString()}::timestamptz order by next_attempt_at, storage_key limit 1 for update skip locked)
        returning storage_key, attempts`,
    )
    return row ? { storageKey: row.storage_key, attempts: row.attempts } : null
  }

  async complete(job: AttachmentObjectCleanupJob): Promise<boolean> {
    const rows = await this.db.execute(
      sql`update ${attachmentObjectCleanups} set delivered_at = ${this.clock().toISOString()}::timestamptz
        where storage_key = ${job.storageKey} and attempts = ${job.attempts} and delivered_at is null returning 1`,
    )
    return rows.length === 1
  }

  async fail(job: AttachmentObjectCleanupJob): Promise<boolean> {
    const backoff = Math.min(60_000 * 2 ** Math.min(job.attempts - 1, 10), MAX_BACKOFF_MS)
    const rows = await this.db.execute(
      sql`update ${attachmentObjectCleanups} set next_attempt_at = ${new Date(this.clock().getTime() + backoff).toISOString()}::timestamptz
        where storage_key = ${job.storageKey} and attempts = ${job.attempts} and delivered_at is null returning 1`,
    )
    return rows.length === 1
  }
}
