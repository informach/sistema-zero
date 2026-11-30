import { canonicalJson, sha256Hex } from '@sistemazero/core/creations/content-fingerprint'
import type { HostingBenefitsResolution } from '@sistemazero/core/multiplayer'
import { asc, inArray, sql } from 'drizzle-orm'
import { readPurchasedHostingBenefits } from '../../../domain/entitlement/hosting-snapshot-benefits'
import type { PurchaseSource } from '../../../domain/ports/purchase-contract.port'
import {
  type HostingSourceDefinition,
  HostingSourceUnavailableError,
} from '../../../domain/studio/hosting-source-state'
import type { Database } from './db'
import type { VerifiedHostingSourceRecord } from './hosting-source.reader'
import { entitlements } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
type Authority = Extract<HostingSourceDefinition['authority'], { kind: 'entitlement' }>
export interface FrozenFinancialHostingBenefits {
  source: PurchaseSource
  authority: Authority
  benefits: HostingBenefitsResolution
}
const MAX_FROZEN_ENTITLEMENT_BYTES = 4 * 1024 * 1024

/** Same transaction/account fence as the normalized read. This never treats a digest as a benefit. */
export async function readFrozenFinancialHostingBenefits(
  tx: Transaction,
  verified: VerifiedHostingSourceRecord[],
): Promise<Map<string, FrozenFinancialHostingBenefits>> {
  const entries = new Map<string, FrozenFinancialHostingBenefits>()
  const dependencies = new Map<string, { version: number | null; hash: string }>()
  for (const { snapshot } of verified) {
    const { source, authority } = snapshot.definition
    if (
      (source.kind !== 'purchase' && source.kind !== 'subscription') ||
      authority.kind !== 'entitlement' ||
      authority.origin.kind === 'manual'
    )
      continue
    if (entries.has(authority.entitlementId)) throw new HostingSourceUnavailableError()
    entries.set(authority.entitlementId, {
      source: { kind: authority.origin.kind, id: authority.origin.id },
      authority,
      benefits: { status: 'unresolved', reason: 'invalid-benefits' },
    })
    const dependency = snapshot.dependencies.find(
      (value) => value.kind === 'benefits' && value.id === authority.entitlementId,
    )
    if (dependency) dependencies.set(authority.entitlementId, dependency)
  }
  if (!entries.size) return entries
  const ids = [...entries.keys()]
  const metadata = await tx
    .select({
      id: entitlements.id,
      userId: entitlements.userId,
      productId: entitlements.productId,
      sourceKind: entitlements.sourceKind,
      sourceId: sql<
        string | null
      >`case when octet_length(${entitlements.sourceId})=36 then ${entitlements.sourceId} else null end`,
      bytes: sql<number>`octet_length(${entitlements.snapshot}::text)`,
    })
    .from(entitlements)
    .where(inArray(entitlements.id, ids))
    .orderBy(asc(entitlements.id))
    .limit(ids.length + 1)
    .for('share')
  let totalBytes = 0
  const matching: string[] = []
  for (const row of metadata) {
    const expected = entries.get(row.id)
    // Missing or rebound legacy authority stays unresolved; never load another owner's body.
    if (
      !expected ||
      row.userId !== expected.authority.ownerId ||
      row.productId !== expected.authority.productId ||
      row.sourceKind !== expected.source.kind ||
      row.sourceId !== expected.source.id ||
      !Number.isSafeInteger(row.bytes) ||
      row.bytes <= 0
    )
      continue
    totalBytes += row.bytes
    if (totalBytes > MAX_FROZEN_ENTITLEMENT_BYTES) throw new HostingSourceUnavailableError()
    matching.push(row.id)
  }
  if (!matching.length) return entries
  const records = await tx
    .select({ id: entitlements.id, snapshot: entitlements.snapshot })
    .from(entitlements)
    .where(inArray(entitlements.id, matching))
    .orderBy(asc(entitlements.id))
    .limit(matching.length + 1)
  if (records.length !== matching.length) throw new HostingSourceUnavailableError()
  for (const row of records) {
    const expected = entries.get(row.id),
      dependency = dependencies.get(row.id)
    if (
      !expected ||
      !dependency ||
      dependency.version === null ||
      (await sha256Hex(canonicalJson(row.snapshot))) !== expected.authority.snapshotHash
    )
      continue
    const benefits = await readPurchasedHostingBenefits(row.snapshot)
    if (
      benefits.status === 'resolved' &&
      (await sha256Hex(canonicalJson(benefits))) === dependency.hash
    )
      expected.benefits = benefits
  }
  return entries
}
