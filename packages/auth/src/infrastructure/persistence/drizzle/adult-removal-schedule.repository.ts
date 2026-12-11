import { and, asc, eq, isNull, lt, lte, notInArray, or, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import type {
  AdultRemovalSchedule,
  ClaimedAdultRemoval,
} from '../../../domain/ports/adult-removal-schedule.port'
import { adultRemovalNeedsReview } from '../../../domain/user/adult-removal-scheduling'
import type { Database } from './db'
import {
  adultRemovalOperations,
  adultRemovalExecution as execution,
  adultRemovalFinalizations as finalizations,
} from './schema'

export const ADULT_REMOVAL_LEASE_MS = 120_000
const MAX_CONTENDED_CANDIDATES = 25
// FOR UPDATE OF names a FROM relation, without its schema qualification.
const operations = alias(adultRemovalOperations, 'pending_removal_operation')
type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** No network under locks. Leases schedule existing confirmations; they never authorize a purge. */
export class DrizzleAdultRemovalSchedule implements AdultRemovalSchedule {
  constructor(
    private readonly db: Pick<Database, 'transaction'>,
    private readonly clock: () => Date,
    private readonly newId: () => string,
  ) {}

  private now() {
    const at = this.clock()
    if (!Number.isFinite(at.getTime())) throw new Error('Relógio inválido para o agendamento.')
    return at
  }

  claim(): Promise<ClaimedAdultRemoval | null> {
    const at = this.now()
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`set local lock_timeout = '2s'`)
      const contended: string[] = []
      // O lock da operação não atualiza sua versão MVCC. O LEFT JOIN pode ter sido
      // lido antes do commit de outra réplica; só o CAS na linha do lease pode publicá-lo.
      // Cada nova escolha usa um snapshot fresco e exclui candidatos já disputados.
      for (let scan = 0; scan < MAX_CONTENDED_CANDIDATES; scan++) {
        const [candidate] = await tx
          .select({
            operationId: operations.id,
            accountId: operations.targetAccountId,
            purposeHash: operations.purposeHash,
          })
          .from(operations)
          .leftJoin(execution, eq(execution.operationId, operations.id))
          .leftJoin(finalizations, eq(finalizations.operationId, operations.id))
          .where(
            and(
              isNull(finalizations.operationId),
              contended.length ? notInArray(operations.id, contended) : undefined,
              sql`coalesce(${execution.nextAttemptAt},${operations.confirmedAt}) <= ${at.toISOString()}::timestamptz`,
              or(
                isNull(execution.operationId),
                and(
                  eq(execution.state, 'pending'),
                  lte(execution.nextAttemptAt, at),
                  or(isNull(execution.leaseUntil), lte(execution.leaseUntil, at)),
                ),
              ),
              sql`coalesce(${execution.attemptCount},0) < 2147483647`,
            ),
          )
          .orderBy(
            sql`coalesce(${execution.nextAttemptAt},${operations.confirmedAt})`,
            asc(operations.id),
          )
          .limit(1)
          .for('update', { of: operations, skipLocked: true })
        if (!candidate) return null
        const claim = {
          operationId: candidate.operationId,
          accountId: candidate.accountId,
          purposeHash: candidate.purposeHash,
          leaseToken: this.newId(),
        }
        const values = {
          state: 'pending' as const,
          nextAttemptAt: at,
          attemptCount: 1,
          lastAttemptAt: at,
          leaseToken: claim.leaseToken,
          leaseUntil: new Date(at.getTime() + ADULT_REMOVAL_LEASE_MS),
        }
        const [stored] = await tx
          .insert(execution)
          .values({ operationId: claim.operationId, ...values })
          .onConflictDoUpdate({
            target: execution.operationId,
            set: { ...values, attemptCount: sql`${execution.attemptCount}+1` },
            setWhere: and(
              eq(execution.state, 'pending'),
              lte(execution.nextAttemptAt, at),
              or(isNull(execution.leaseUntil), lte(execution.leaseUntil, at)),
              lt(execution.attemptCount, 2147483647),
              sql`not exists(select 1 from ${finalizations} where ${finalizations.operationId}=auth.adult_removal_execution.operation_id)`,
            ),
          })
          .returning({ attemptCount: execution.attemptCount })
        if (!stored) {
          contended.push(candidate.operationId)
          continue
        }
        const finished = this.now()
        if (finished < at || finished >= values.leaseUntil)
          throw new Error('Janela do agendamento vencida.')
        return { ...claim, attemptCount: stored.attemptCount }
      }
      return null
    })
  }

  private matches(claim: ClaimedAdultRemoval) {
    return and(
      eq(execution.operationId, claim.operationId),
      eq(execution.leaseToken, claim.leaseToken),
      eq(execution.attemptCount, claim.attemptCount),
    )
  }

  private withLease(
    claim: ClaimedAdultRemoval,
    work: (tx: Transaction, at: Date) => Promise<boolean>,
  ) {
    const started = this.now()
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`set local lock_timeout = '2s'`)
      const [row] = await tx
        .select({ until: execution.leaseUntil, attempted: execution.lastAttemptAt })
        .from(execution)
        .where(this.matches(claim))
        .for('update')
      const at = this.now()
      if (!row?.until || at < started || at < row.attempted || at >= row.until) return false
      await tx.execute(
        sql`select set_config('statement_timeout',${`${Math.max(1, Math.min(5000, row.until.getTime() - at.getTime()))}ms`},true)`,
      )
      const result = await work(tx, at),
        finished = this.now()
      if (finished < at || finished >= row.until) throw new Error('Janela do resultado vencida.')
      return result
    })
  }

  async failed(claim: ClaimedAdultRemoval, code: string) {
    if (!/^[A-Z][A-Z0-9_]{0,95}$/.test(code)) throw new Error('Código de falha inválido.')
    const review = adultRemovalNeedsReview(code),
      delay = Math.min(60_000 * 2 ** Math.min(Math.max(claim.attemptCount - 1, 0), 6), 3_600_000)
    return this.withLease(claim, async (tx, at) => {
      const rows = await tx
        .update(execution)
        .set({
          state: review ? 'review' : 'pending',
          nextAttemptAt: new Date(at.getTime() + delay),
          lastFailureCode: code,
          leaseToken: null,
          leaseUntil: null,
        })
        .where(
          and(
            this.matches(claim),
            sql`not exists(select 1 from ${finalizations} where ${finalizations.operationId}=${execution.operationId})`,
          ),
        )
        .returning({ id: execution.operationId })
      return rows.length === 1
    })
  }

  async completed(claim: ClaimedAdultRemoval) {
    return this.withLease(claim, async (tx) => {
      const rows = await tx
        .update(execution)
        .set({ leaseToken: null, leaseUntil: null })
        .where(
          and(
            this.matches(claim),
            sql`exists(select 1 from ${finalizations} where ${finalizations.operationId}=${execution.operationId} and ${finalizations.targetAccountId}=${claim.accountId}::uuid and ${finalizations.purposeHash}=${claim.purposeHash})`,
          ),
        )
        .returning({ id: execution.operationId })
      return rows.length === 1
    })
  }
}
