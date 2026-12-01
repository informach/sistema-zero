import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { MULTIPLAYER_LIMITS_V1 } from '@sistemazero/core/multiplayer'
import { and, asc, eq, getTableColumns, inArray, or, sql } from 'drizzle-orm'
import { FinancialSourceConflictError } from '../../../domain/entitlement/financial-source.errors'
import {
  type HostingSourceSnapshot,
  HostingSourceUnavailableError,
} from '../../../domain/studio/hosting-source-state'
import type { Database } from './db'
import { assertFinancialSourceHeadRecord } from './financial-source-record'
import { financialEntitlementSourceHeads as heads } from './financial-source-schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
export interface StoredFinancialHostingProof {
  sourceVersion: number
  snapshotHash: string
  observedAt: string
  expiresAt: string
}
const MAX_FINANCIAL_PROOF_BYTES = 8 * 1024 * 1024
const MAX_FINANCIAL_PROOF_METADATA_BYTES = 4 * 1024 * 1024
const { snapshot: _body, ...metadataColumns } = getTableColumns(heads)

/**
 * Caller holds the actual account lock. Reads bounded current heads, never an exact old paid
 * version. Metadata/body integrity is checked here; the final clock/lease check follows all reads.
 */
export async function readStoredFinancialHostingProofs(
  tx: Transaction,
  accountId: string,
  normalized: readonly HostingSourceSnapshot[],
): Promise<Map<string, StoredFinancialHostingProof>> {
  const payments = new Set<string>(),
    subscriptions = new Set<string>()
  for (const source of normalized) {
    if (source.resolution.status !== 'resolved') continue
    const definition = source.definition
    if (
      (definition.source.kind === 'purchase' || definition.source.kind === 'subscription') &&
      definition.authority.kind === 'entitlement'
    ) {
      const origin = definition.authority.origin
      if (origin.kind === 'payment') payments.add(origin.id)
      else if (origin.kind === 'subscription') subscriptions.add(origin.id)
    }
  }
  const selector = or(
    payments.size
      ? and(eq(heads.sourceKind, 'payment'), inArray(heads.sourceId, [...payments]))
      : undefined,
    subscriptions.size
      ? and(eq(heads.sourceKind, 'subscription'), inArray(heads.sourceId, [...subscriptions]))
      : undefined,
  )
  const proofs = new Map<string, StoredFinancialHostingProof>()
  if (!selector) return proofs
  const scope = and(eq(heads.accountId, accountId), selector),
    metadata = await tx
      .select({ ...metadataColumns, bytes: sql<number>`octet_length(${heads.snapshot}::text)` })
      .from(heads)
      .where(scope)
      .orderBy(asc(heads.sourceKind), asc(heads.sourceId))
      .limit(4097)
  if (
    metadata.length > 4096 ||
    new TextEncoder().encode(
      canonicalJson(metadata.map((row) => ({ ...stamp(row), bytes: row.bytes }))),
    ).byteLength > MAX_FINANCIAL_PROOF_METADATA_BYTES
  )
    throw new HostingSourceUnavailableError()
  let bytes = 0
  for (const row of metadata) {
    if (!Number.isSafeInteger(row.bytes) || row.bytes <= 0)
      throw new HostingSourceUnavailableError()
    bytes += row.bytes
    if (bytes > MAX_FINANCIAL_PROOF_BYTES) throw new HostingSourceUnavailableError()
  }
  if (!metadata.length) return proofs
  const records = await tx
    .select()
    .from(heads)
    .where(scope)
    .orderBy(asc(heads.sourceKind), asc(heads.sourceId))
    .limit(4097)
  if (records.length !== metadata.length) throw new HostingSourceUnavailableError()
  for (const [index, head] of records.entries()) {
    const expected = metadata[index]
    if (!expected || canonicalJson(stamp(head)) !== canonicalJson(stamp(expected)))
      throw new HostingSourceUnavailableError()
    if (head.deletionFencedAt !== null) continue
    try {
      await assertFinancialSourceHeadRecord(head)
    } catch (error) {
      // A corrupt financial proof cannot authorize its source, but another confirmed source can.
      if (error instanceof FinancialSourceConflictError) continue
      throw error
    }
    // Integrity/freshness proves what was observed, not that money is available.
    // No producer identity can turn an explicitly unknown capture set into positive authority.
    if (head.snapshot.facts.unavailable) continue
    proofs.set(financialProofKey(head.sourceKind, head.sourceId), {
      sourceVersion: head.sourceVersion,
      snapshotHash: head.snapshotHash,
      observedAt: head.sourceObservedAt.toISOString(),
      expiresAt: new Date(
        head.sourceObservedAt.getTime() + MULTIPLAYER_LIMITS_V1.rightsLeaseMs,
      ).toISOString(),
    })
  }
  return proofs
}
export const financialProofKey = (kind: 'payment' | 'subscription', id: string) => `${kind}:${id}`
function stamp(row: Omit<typeof heads.$inferSelect, 'snapshot'>) {
  return {
    sourceKind: row.sourceKind,
    sourceId: row.sourceId,
    sourceVersion: row.sourceVersion,
    eventId: row.eventId,
    accountId: row.accountId,
    consumerId: row.consumerId,
    snapshotHash: row.snapshotHash,
    inputHash: row.inputHash,
    contractHash: row.contractHash,
    sourceObservedAt: row.sourceObservedAt.toISOString(),
    deletionFencedAt: row.deletionFencedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}
