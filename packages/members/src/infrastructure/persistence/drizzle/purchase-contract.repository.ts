import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { and, eq, isNull, sql } from 'drizzle-orm'
import {
  capturePurchaseContract,
  PurchaseContractConflictError,
  PurchaseContractInvalidError,
  PurchaseContractUnavailableError,
  PurchaseSourceSchema,
} from '../../../domain/entitlement/purchase-contract'
import type {
  PurchaseContractProposal,
  PurchaseContractRepository,
  PurchaseSource,
  StoredPurchaseContract,
} from '../../../domain/ports/purchase-contract.port'
import { lockBillingAccount } from './billing-owner-lock'
import type { MembersDatabaseExecutor } from './db'
import { purchaseFulfillmentContracts } from './purchase-contract-schema'

function fromRow(
  row: typeof purchaseFulfillmentContracts.$inferSelect,
  accountId: string,
): StoredPurchaseContract {
  if (row.accountId !== accountId) throw new PurchaseContractConflictError()
  let captured: ReturnType<typeof capturePurchaseContract>
  try {
    captured = capturePurchaseContract({
      accountId: row.accountId,
      source: { kind: row.sourceKind, id: row.sourceId },
      fulfillment: row.fulfillment,
      accessPolicy: row.accessPolicy,
      termsVersion: row.termsVersion,
      billingIntervalMonths: row.billingIntervalMonths,
      purchasedAt: row.purchasedAt,
    })
  } catch (error) {
    if (error instanceof PurchaseContractInvalidError) throw new PurchaseContractConflictError()
    throw error
  }
  if (captured.contractHash !== row.contractHash) throw new PurchaseContractConflictError()
  return {
    ...captured.proposal,
    contractHash: row.contractHash,
    capturedAt: new Date(row.capturedAt.getTime()),
    fulfilledAt: row.fulfilledAt ? new Date(row.fulfilledAt.getTime()) : null,
  }
}

export class DrizzlePurchaseContractRepository implements PurchaseContractRepository {
  constructor(private readonly db: MembersDatabaseExecutor) {}
  async find(rawAccountId: string, input: PurchaseSource) {
    // Historical providers may use opaque IDs. A UUID-keyed new contract cannot exist for them.
    if (!IdentityUuidSchema.safeParse(input.id).success) return null
    const accountId = IdentityUuidSchema.parse(rawAccountId),
      source = PurchaseSourceSchema.parse(input)
    const [row] = await this.db
      .select()
      .from(purchaseFulfillmentContracts)
      .where(
        and(
          eq(purchaseFulfillmentContracts.sourceKind, source.kind),
          eq(purchaseFulfillmentContracts.sourceId, source.id),
        ),
      )
      .limit(1)
    return row ? fromRow(row, accountId) : null
  }
  async capture(input: PurchaseContractProposal) {
    const { proposal, contractHash } = capturePurchaseContract(input)
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`set local lock_timeout='1500ms'`)
      await tx.execute(sql`set local statement_timeout='5000ms'`)
      await lockBillingAccount(tx, proposal.accountId)
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`members-purchase-contract:${proposal.source.kind}:${proposal.source.id}`},0))`,
      )
      await tx
        .insert(purchaseFulfillmentContracts)
        .values({
          sourceKind: proposal.source.kind,
          sourceId: proposal.source.id,
          accountId: proposal.accountId,
          contractHash,
          fulfillment: proposal.fulfillment,
          accessPolicy: proposal.accessPolicy,
          termsVersion: proposal.termsVersion,
          billingIntervalMonths: proposal.billingIntervalMonths,
          purchasedAt: proposal.purchasedAt,
        })
        .onConflictDoNothing()
      const [row] = await tx
        .select()
        .from(purchaseFulfillmentContracts)
        .where(
          and(
            eq(purchaseFulfillmentContracts.sourceKind, proposal.source.kind),
            eq(purchaseFulfillmentContracts.sourceId, proposal.source.id),
          ),
        )
        .for('update')
      if (!row) throw new PurchaseContractUnavailableError()
      const stored = fromRow(row, proposal.accountId)
      if (stored.contractHash !== contractHash) throw new PurchaseContractConflictError()
      return stored
    })
  }
  async markFulfilled(rawAccountId: string, input: PurchaseSource, contractHash: string) {
    const accountId = IdentityUuidSchema.parse(rawAccountId),
      source = PurchaseSourceSchema.parse(input)
    await this.db.transaction(async (tx) => {
      await tx.execute(sql`set local lock_timeout='1500ms'`)
      await tx.execute(sql`set local statement_timeout='5000ms'`)
      await lockBillingAccount(tx, accountId)
      const [row] = await tx
        .select()
        .from(purchaseFulfillmentContracts)
        .where(
          and(
            eq(purchaseFulfillmentContracts.sourceKind, source.kind),
            eq(purchaseFulfillmentContracts.sourceId, source.id),
          ),
        )
        .for('update')
      if (!row) throw new PurchaseContractUnavailableError()
      const stored = fromRow(row, accountId)
      if (stored.contractHash !== contractHash) throw new PurchaseContractConflictError()
      await tx
        .update(purchaseFulfillmentContracts)
        .set({
          fulfilledAt: sql`greatest(${purchaseFulfillmentContracts.capturedAt},clock_timestamp())`,
        })
        .where(
          and(
            eq(purchaseFulfillmentContracts.sourceKind, source.kind),
            eq(purchaseFulfillmentContracts.sourceId, source.id),
            isNull(purchaseFulfillmentContracts.fulfilledAt),
          ),
        )
    })
  }
}
