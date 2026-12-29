import type { LearnerAttachmentCleanupJob } from '@sistemazero/core/account-removal/learner'
import { sql } from 'drizzle-orm'
import type { Database } from './db'
import { learnerAttachmentCleanups } from './learner-removal-peer.schema'

const LEASE_MS = 5 * 60_000
const MAX_BACKOFF_MS = 60 * 60_000

/**
 * A fila dos anexos da criança excluída (`hub/<perfil>/` no R2 UGC). Pedir arrenda a linha por 5
 * minutos e conta a tentativa; concluir e falhar só valem para a tentativa arrendada. A linha
 * concluída fica como recibo (só o perfil e o prefixo, sem conteúdo).
 */
export class DrizzleLearnerAttachmentCleanupRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async claim(): Promise<LearnerAttachmentCleanupJob | null> {
    const now = this.clock()
    const [row] = await this.db.execute<{ profile_id: string; prefix: string; attempts: number }>(
      sql`update ${learnerAttachmentCleanups} set attempts = attempts + 1, next_attempt_at = ${new Date(now.getTime() + LEASE_MS).toISOString()}::timestamptz
        where profile_id = (select profile_id from ${learnerAttachmentCleanups} where delivered_at is null and next_attempt_at <= ${now.toISOString()}::timestamptz order by next_attempt_at, profile_id limit 1 for update skip locked)
        returning profile_id, prefix, attempts`,
    )
    return row ? { profileId: row.profile_id, prefix: row.prefix, attempts: row.attempts } : null
  }

  async complete(job: LearnerAttachmentCleanupJob): Promise<boolean> {
    const rows = await this.db.execute(
      sql`update ${learnerAttachmentCleanups} set delivered_at = ${this.clock().toISOString()}::timestamptz
        where profile_id = ${job.profileId}::uuid and prefix = ${job.prefix} and attempts = ${job.attempts} and delivered_at is null returning 1`,
    )
    return rows.length === 1
  }

  async fail(job: LearnerAttachmentCleanupJob): Promise<boolean> {
    const backoff = Math.min(60_000 * 2 ** Math.min(job.attempts - 1, 10), MAX_BACKOFF_MS)
    const rows = await this.db.execute(
      sql`update ${learnerAttachmentCleanups} set next_attempt_at = ${new Date(this.clock().getTime() + backoff).toISOString()}::timestamptz
        where profile_id = ${job.profileId}::uuid and attempts = ${job.attempts} and delivered_at is null returning 1`,
    )
    return rows.length === 1
  }
}
