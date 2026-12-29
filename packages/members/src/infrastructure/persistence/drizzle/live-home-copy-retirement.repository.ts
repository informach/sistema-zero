import { sql } from 'drizzle-orm'
import type { Database } from './db'
import { liveHomeCopyRetirements } from './live-home-copy-retirement.schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
const LEASE_MS = 5 * 60_000
const MAX_BACKOFF_MS = 60 * 60_000

/** Enfileira a retirada das cópias das vagas (na mesma transação que as tira ou apaga). */
export async function queueLiveHomeCopyRetirements(
  tx: Tx | Database,
  enrollmentIds: readonly string[],
  reason: 'revoked' | 'erased',
  now: Date,
) {
  if (!enrollmentIds.length) return 0
  const rows = await tx
    .insert(liveHomeCopyRetirements)
    .values(
      [...new Set(enrollmentIds)].map((enrollmentId) => ({
        enrollmentId,
        prefix: `live-home-copies/v1/${enrollmentId}/`,
        reason,
        createdAt: now,
        nextAttemptAt: now,
      })),
    )
    .onConflictDoNothing()
    .returning({ id: liveHomeCopyRetirements.enrollmentId })
  return rows.length
}

export type LiveHomeCopyRetirementJob = { enrollmentId: string; prefix: string; attempts: number }

/** A fila: pedir arrenda por 5 minutos; concluir e falhar só valem para a tentativa arrendada. */
export class DrizzleLiveHomeCopyRetirementRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async claim(): Promise<LiveHomeCopyRetirementJob | null> {
    const now = this.clock()
    const [row] = await this.db.execute<{
      enrollment_id: string
      prefix: string
      attempts: number
    }>(
      sql`update ${liveHomeCopyRetirements} set attempts = attempts + 1, next_attempt_at = ${new Date(now.getTime() + LEASE_MS).toISOString()}::timestamptz
        where enrollment_id = (select enrollment_id from ${liveHomeCopyRetirements} where delivered_at is null and next_attempt_at <= ${now.toISOString()}::timestamptz order by next_attempt_at, enrollment_id limit 1 for update skip locked)
        returning enrollment_id, prefix, attempts`,
    )
    return row
      ? { enrollmentId: row.enrollment_id, prefix: row.prefix, attempts: row.attempts }
      : null
  }

  async complete(job: LiveHomeCopyRetirementJob) {
    const rows = await this.db.execute(
      sql`update ${liveHomeCopyRetirements} set delivered_at = ${this.clock().toISOString()}::timestamptz where enrollment_id = ${job.enrollmentId}::uuid and attempts = ${job.attempts} and delivered_at is null returning 1`,
    )
    return rows.length === 1
  }

  async fail(job: LiveHomeCopyRetirementJob) {
    const backoff = Math.min(60_000 * 2 ** Math.min(job.attempts - 1, 10), MAX_BACKOFF_MS)
    const rows = await this.db.execute(
      sql`update ${liveHomeCopyRetirements} set next_attempt_at = ${new Date(this.clock().getTime() + backoff).toISOString()}::timestamptz where enrollment_id = ${job.enrollmentId}::uuid and attempts = ${job.attempts} and delivered_at is null returning 1`,
    )
    return rows.length === 1
  }
}
