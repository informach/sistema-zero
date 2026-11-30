import { FinancialSourceObservationSchema } from '@sistemazero/core/commerce'
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations/content-fingerprint'
import { FinancialSourceConflictError } from '../../../domain/entitlement/financial-source.errors'
import type { financialEntitlementSourceHeads } from './financial-source-schema'

/** Original stored receipt encoding. Do not add fields or reinterpret historical hashes. */
export async function financialSourceApplicationHash(value: {
  accountId: string
  contractHash: string
  sourceKind: string
  sourceId: string
  consumerId: string
  sourceVersion: number
  eventId: string
  snapshotHash: string
}) {
  return sha256Hex(canonicalJson({ version: 1, ...value }))
}

/** Integrity of trusted persisted evidence, not authentication of an arbitrary request body. */
export async function assertFinancialSourceHeadRecord(
  head: typeof financialEntitlementSourceHeads.$inferSelect,
) {
  if (!Number.isFinite(head.sourceObservedAt.getTime())) throw new FinancialSourceConflictError()
  const parsed = FinancialSourceObservationSchema.safeParse({
    version: 1,
    reference: {
      version: 1,
      source: { kind: head.sourceKind, id: head.sourceId },
      sourceVersion: head.sourceVersion,
      eventId: head.eventId,
      consumerId: head.consumerId,
      snapshotHash: head.snapshotHash,
    },
    snapshot: head.snapshot,
    observedAt: head.sourceObservedAt.toISOString(),
  })
  if (
    !parsed.success ||
    (await sha256Hex(canonicalJson(parsed.data.snapshot))) !== head.snapshotHash ||
    (await financialSourceApplicationHash({
      accountId: head.accountId,
      contractHash: head.contractHash,
      sourceKind: head.sourceKind,
      sourceId: head.sourceId,
      consumerId: head.consumerId,
      sourceVersion: head.sourceVersion,
      eventId: head.eventId,
      snapshotHash: head.snapshotHash,
    })) !== head.inputHash
  )
    throw new FinancialSourceConflictError()
}
