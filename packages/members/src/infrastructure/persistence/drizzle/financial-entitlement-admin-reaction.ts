import {
  FINANCIAL_SOURCE_MAX_BYTES,
  type FinancialSourceObservation,
} from '@sistemazero/core/commerce'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { and, eq, sql } from 'drizzle-orm'
import { FinancialSourceConflictError } from '../../../domain/entitlement/financial-source.errors'
import { MURAL_GIFT_ACCESS } from '../../../domain/entitlement/mural-visitor'
import { HostingSourceUnavailableError } from '../../../domain/studio/hosting-source-state'
import type { Database } from './db'
import { entitlementAccessHeads } from './entitlement-access-head-schema'
import { normalizeFinancialEntitlementsAndHosting } from './financial-entitlement-normalizer'
import { assertFinancialSourceHeadRecord } from './financial-source-record'
import { financialEntitlementSourceHeads as heads } from './financial-source-schema'
import { DrizzlePurchaseContractRepository } from './purchase-contract.repository'
import type { entitlements } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Reads only an already confirmed buyer/fulfilled contract. No Auth mapping or fresh money is invented. */
export async function reactToFinancialEntitlementAdmin(
  tx: Transaction,
  row: typeof entitlements.$inferSelect,
  clock: () => Date,
): Promise<string | null> {
  if (row.sourceKind !== 'payment' && row.sourceKind !== 'subscription') return null
  if (!IdentityUuidSchema.safeParse(row.sourceId).success) return null
  const [accessHead] = await tx
    .select({
      accountId: entitlementAccessHeads.accountId,
      kind: entitlementAccessHeads.sourceKind,
      id: entitlementAccessHeads.sourceId,
    })
    .from(entitlementAccessHeads)
    .where(eq(entitlementAccessHeads.entitlementId, row.id))
    .limit(1)
  if (accessHead && accessHead.accountId !== row.userId) throw new FinancialSourceConflictError()
  const parts = row.idempotencyKey.split(':'),
    recordedParent =
      row.sourceKind === 'payment' &&
      row.productId === MURAL_GIFT_ACCESS.kids.visitorProductId &&
      parts.length === 3 &&
      parts[0] === 'subscription-visitor' &&
      parts[2] === row.productId &&
      IdentityUuidSchema.safeParse(parts[1]).success
        ? { kind: 'subscription' as const, id: parts[1]! }
        : null,
    source = accessHead
      ? { kind: accessHead.kind, id: accessHead.id }
      : (recordedParent ?? { kind: row.sourceKind, id: row.sourceId })
  const selector = and(eq(heads.sourceKind, source.kind), eq(heads.sourceId, source.id))
  const [metadata] = await tx
    .select({
      accountId: heads.accountId,
      bytes: sql<number>`octet_length(${heads.snapshot}::text)`,
    })
    .from(heads)
    .where(selector)
    .limit(1)
  // Legacy profile owners need actual Auth reconciliation, not a guessed account lock.
  if (!metadata || metadata.accountId !== row.userId) return null
  if (
    !Number.isSafeInteger(metadata.bytes) ||
    metadata.bytes <= 0 ||
    metadata.bytes > 4 * FINANCIAL_SOURCE_MAX_BYTES
  )
    throw new HostingSourceUnavailableError()
  const [head] = await tx.select().from(heads).where(selector).limit(1)
  if (!head || head.accountId !== row.userId || head.deletionFencedAt)
    throw new FinancialSourceConflictError()
  await assertFinancialSourceHeadRecord(head)
  const contracts = new DrizzlePurchaseContractRepository(tx)
  const contract = await contracts.find(head.accountId, source)
  if (!contract?.fulfilledAt || contract.contractHash !== head.contractHash)
    throw new FinancialSourceConflictError()
  const observation: FinancialSourceObservation = {
    version: 1,
    reference: {
      version: 1,
      eventId: head.eventId,
      source,
      consumerId: head.consumerId,
      sourceVersion: head.sourceVersion,
      snapshotHash: head.snapshotHash,
    },
    snapshot: head.snapshot,
    observedAt: head.sourceObservedAt.toISOString(),
  }
  // The old observation remains old. Readers still enforce its absolute lease;
  // a new independent manual intent can be applied without refreshing money.
  await normalizeFinancialEntitlementsAndHosting(
    tx,
    { accountId: head.accountId, source, observation, contracts },
    clock,
  )
  return head.accountId
}
