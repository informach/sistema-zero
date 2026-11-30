import { randomUUID } from 'node:crypto'
import { FinancialSourceReferenceSchema } from '@sistemazero/core/commerce'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { and, eq, gt, isNull, lte, or, sql } from 'drizzle-orm'
import { PurchaseSourceSchema } from '../../../domain/entitlement/purchase-contract'
import type {
  FinancialRefreshClaim,
  FinancialRefreshCoordinationPort,
  FinancialRefreshWork,
} from '../../../domain/ports/financial-refresh-coordination.port'
import type { PurchaseSource } from '../../../domain/ports/purchase-contract.port'
import { lockBillingAccountState } from './billing-owner-lock'
import type { Database } from './db'
import { financialSourceRefreshClaims as claims } from './financial-refresh-schema'
import { assertFinancialSourceHeadRecord } from './financial-source-record'
import { financialEntitlementSourceHeads as heads } from './financial-source-schema'
import { DrizzlePurchaseContractRepository } from './purchase-contract.repository'

/** Persisted coalescing across profiles and replicas, independent of rights/projection versions. */
export class DrizzleFinancialRefreshCoordination implements FinancialRefreshCoordinationPort {
  constructor(private readonly db: Database) {}

  async claim(rawAccountId: string, rawSource: PurchaseSource): Promise<FinancialRefreshClaim> {
    const accountId = IdentityUuidSchema.parse(rawAccountId)
    const source = PurchaseSourceSchema.parse(rawSource)
    return this.db.transaction<FinancialRefreshClaim>(async (tx) => {
      await tx.execute(sql`set local lock_timeout='1500ms'`)
      await tx.execute(sql`set local statement_timeout='5000ms'`)
      const account = await lockBillingAccountState(tx, accountId)
      if (account.deletionFencedAt) return { status: 'account-deleted' }
      const sourceScope = and(
        eq(heads.accountId, accountId),
        eq(heads.sourceKind, source.kind),
        eq(heads.sourceId, source.id),
      )
      const [owner] = await tx
        .select({ deleted: heads.deletionFencedAt })
        .from(heads)
        .where(sourceScope)
        .limit(1)
      if (!owner) return { status: 'missing' }
      if (owner.deleted) return { status: 'account-deleted' }
      // Duplicate callers need only bounded metadata. Do not fetch/hash a large financial
      // snapshot again while another replica works or the original observation is cooling down.
      const [scheduled] = await tx
        .select({
          busy: sql<boolean>`${claims.nextAttemptAt}>statement_timestamp() or (${claims.token} is not null and ${claims.leaseUntil}>statement_timestamp())`,
        })
        .from(claims)
        .where(and(eq(claims.sourceKind, source.kind), eq(claims.sourceId, source.id)))
        .limit(1)
      if (scheduled?.busy) return { status: 'busy' }
      const [head] = await tx.select().from(heads).where(sourceScope).limit(1).for('update')
      if (!head) return { status: 'missing' }
      if (head.deletionFencedAt) return { status: 'account-deleted' }
      await assertFinancialSourceHeadRecord(head)
      const contract = await new DrizzlePurchaseContractRepository(tx).find(accountId, source)
      const original = head.snapshot.facts.purchaseContract
      if (!original || !contract?.fulfilledAt || contract.contractHash !== head.contractHash)
        return { status: 'review' }
      const requested = FinancialSourceReferenceSchema.parse({
        version: 1,
        eventId: head.eventId,
        source,
        consumerId: head.consumerId,
        sourceVersion: head.sourceVersion,
        snapshotHash: head.snapshotHash,
      })
      const token = randomUUID()
      const timing = {
        token,
        leaseUntil: sql`statement_timestamp()+interval '20 seconds'`,
        nextAttemptAt: sql`statement_timestamp()`,
        updatedAt: sql`statement_timestamp()`,
      }
      const [won] = await tx
        .insert(claims)
        .values({
          sourceKind: source.kind,
          sourceId: source.id,
          ...timing,
        })
        .onConflictDoUpdate({
          target: [claims.sourceKind, claims.sourceId],
          set: timing,
          setWhere: and(
            lte(claims.nextAttemptAt, sql`statement_timestamp()`),
            or(isNull(claims.token), lte(claims.leaseUntil, sql`statement_timestamp()`)),
          ),
        })
        .returning({ token: claims.token })
      if (!won) return { status: 'busy' }
      return {
        status: 'claimed',
        work: {
          accountId,
          token,
          contractId: original.id,
          contractHash: contract.contractHash,
          expectedConsumerId: head.consumerId,
          requested,
        },
      }
    })
  }

  async finish(rawWork: FinancialRefreshWork, succeeded: boolean): Promise<boolean> {
    // Capture primitives before any await; the caller cannot retarget a pending completion.
    const accountId = IdentityUuidSchema.parse(rawWork.accountId)
    const token = IdentityUuidSchema.parse(rawWork.token)
    const source = PurchaseSourceSchema.parse(rawWork.requested.source)
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`set local lock_timeout='1500ms'`)
      await tx.execute(sql`set local statement_timeout='5000ms'`)
      const account = await lockBillingAccountState(tx, accountId)
      const [head] = await tx
        .select({ observedAt: heads.sourceObservedAt })
        .from(heads)
        .where(
          and(
            eq(heads.accountId, accountId),
            eq(heads.sourceKind, source.kind),
            eq(heads.sourceId, source.id),
          ),
        )
        .limit(1)
      if (!head) return false
      const success = succeeded && !account.deletionFencedAt
      const nextAttemptAt = success
        ? sql`greatest(statement_timestamp(),least(statement_timestamp()+interval '10 seconds',${head.observedAt.toISOString()}::timestamptz+interval '10 seconds'))`
        : sql`statement_timestamp()+interval '1 second'`
      const [released] = await tx
        .update(claims)
        .set({
          token: null,
          leaseUntil: null,
          nextAttemptAt,
          updatedAt: sql`statement_timestamp()`,
        })
        .where(
          and(
            eq(claims.sourceKind, source.kind),
            eq(claims.sourceId, source.id),
            eq(claims.token, token),
            gt(claims.leaseUntil, sql`statement_timestamp()`),
          ),
        )
        .returning({ id: claims.sourceId })
      return released !== undefined
    })
  }
}
