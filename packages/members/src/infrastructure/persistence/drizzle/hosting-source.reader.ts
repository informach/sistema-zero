import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import {
  type HostingSource,
  hostingSourceIntervalId,
  type PublicationBinding,
  PublicationBindingSchema,
  type RightsInterval,
} from '@sistemazero/core/multiplayer'
import { and, asc, eq, inArray, isNull, or } from 'drizzle-orm'
import { FINANCIAL_HOSTING_NORMALIZER } from '../../../domain/entitlement/financial-hosting-normalization'
import {
  type HostingSourceSnapshot,
  HostingSourceUnavailableError,
  MAX_CURRENT_HOSTING_SOURCES,
} from '../../../domain/studio/hosting-source-state'
import { lockBillingAccount } from './billing-owner-lock'
import type { Database } from './db'
import { readCurrentHostingAdminRevisions } from './hosting-admin-proof.reader'
import {
  financialProofKey,
  readStoredFinancialHostingProofs,
} from './hosting-financial-proof.reader'
import { readFrozenFinancialHostingBenefits } from './hosting-frozen-benefits.reader'
import { verifyHostingSourceRecord } from './hosting-source.store'
import {
  studioHostingSourceHeads as heads,
  studioHostingSourceSnapshots as snapshots,
} from './hosting-source-schema'

export { MAX_CURRENT_HOSTING_SOURCES } from '../../../domain/studio/hosting-source-state'
export const MAX_CURRENT_HOSTING_SOURCE_BYTES = 8 * 1024 * 1024
export const MAX_CURRENT_HOSTING_METADATA_BYTES = 4 * 1024 * 1024
export interface CurrentHostingSources {
  intervals: RightsInterval[]
  evidence: {
    sourceKind: HostingSource['kind']
    sourceId: string
    sourceVersion: number
    eventId: string
    snapshotHash: string
    status: 'resolved' | 'review'
  }[]
  eventIds: string[]
  financialLeases: {
    sourceKind: HostingSource['kind']
    sourceId: string
    observedAt: string
    expiresAt: string
  }[]
}
type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
export interface VerifiedHostingSourceRecord {
  head: typeof heads.$inferSelect
  snapshot: HostingSourceSnapshot
}

/**
 * Current normalized facts only. Caller still owes actual financial/administrative/license authority
 * and ownership/admission checks. The owner lock spans metadata budget and exact snapshot reads.
 */
export async function readCurrentHostingSources(
  tx: Transaction,
  rawBinding: PublicationBinding,
): Promise<CurrentHostingSources> {
  const binding = PublicationBindingSchema.parse(rawBinding)
  await lockBillingAccount(tx, binding.accountId)
  try {
    const verified = await readVerifiedBounded(tx, binding)
    return await materializeCurrentSources(tx, binding, verified)
  } catch (cause) {
    if (cause instanceof HostingSourceUnavailableError) throw cause
    const error = new HostingSourceUnavailableError()
    error.cause = cause
    throw error
  }
}
/** Shared bounded integrity read. A verified snapshot is still not live financial/license authority. */
export async function readVerifiedCurrentHostingSources(
  tx: Transaction,
  rawBinding: PublicationBinding,
): Promise<VerifiedHostingSourceRecord[]> {
  const binding = PublicationBindingSchema.parse(rawBinding)
  await lockBillingAccount(tx, binding.accountId)
  try {
    return await readVerifiedBounded(tx, binding)
  } catch (cause) {
    if (cause instanceof HostingSourceUnavailableError) throw cause
    const error = new HostingSourceUnavailableError()
    error.cause = cause
    throw error
  }
}

async function readVerifiedBounded(
  tx: Transaction,
  binding: PublicationBinding,
): Promise<VerifiedHostingSourceRecord[]> {
  const scope = and(
    eq(heads.accountId, binding.accountId),
    or(isNull(heads.beneficiaryProfileId), eq(heads.beneficiaryProfileId, binding.profileId)),
  )
  const join = and(
    eq(snapshots.sourceKind, heads.sourceKind),
    eq(snapshots.sourceId, heads.sourceId),
    eq(snapshots.sourceVersion, heads.sourceVersion),
  )
  // Stored generated size avoids detoasting/decompressing every JSON just to decide the budget.
  const metadata = await tx
    .select({ head: heads, bytes: snapshots.snapshotBytes })
    .from(heads)
    .innerJoin(snapshots, join)
    .where(scope)
    .orderBy(asc(heads.sourceKind), asc(heads.sourceId))
    .limit(MAX_CURRENT_HOSTING_SOURCES + 1)
  if (metadata.length > MAX_CURRENT_HOSTING_SOURCES) throw new HostingSourceUnavailableError()
  if (
    new TextEncoder().encode(
      canonicalJson(metadata.map((row) => ({ head: headStamp(row.head), bytes: row.bytes }))),
    ).byteLength > MAX_CURRENT_HOSTING_METADATA_BYTES
  )
    throw new HostingSourceUnavailableError()
  let bytes = 0
  for (const row of metadata) {
    if (row.bytes === null || !Number.isSafeInteger(row.bytes) || row.bytes <= 0)
      throw new HostingSourceUnavailableError()
    bytes += row.bytes
    if (bytes > MAX_CURRENT_HOSTING_SOURCE_BYTES) throw new HostingSourceUnavailableError()
  }
  if (!metadata.length) return []
  const records = await tx
    .select({ head: heads, record: snapshots })
    .from(heads)
    .innerJoin(snapshots, join)
    .where(
      and(
        scope,
        inArray(
          heads.eventId,
          metadata.map(({ head }) => head.eventId),
        ),
      ),
    )
    .orderBy(asc(heads.sourceKind), asc(heads.sourceId))
    .limit(MAX_CURRENT_HOSTING_SOURCES + 1)
  if (records.length !== metadata.length) throw new HostingSourceUnavailableError()
  let windowCount = 0
  const verified = records.map((row, index) => {
    const expected = metadata[index]
    if (
      !expected ||
      canonicalJson(headStamp(expected.head)) !== canonicalJson(headStamp(row.head)) ||
      expected.bytes !== row.record.snapshotBytes
    )
      throw new HostingSourceUnavailableError()
    const snapshot = verifyHostingSourceRecord(row.head, row.record, {
      accountId: binding.accountId,
      source: { kind: row.head.sourceKind, id: row.head.sourceId },
    })
    if (snapshot.resolution.status === 'resolved') {
      windowCount += snapshot.resolution.intervals.length
      if (windowCount > 4096) throw new HostingSourceUnavailableError()
    }
    return { head: row.head, snapshot }
  })
  return verified
}

async function materializeCurrentSources(
  tx: Transaction,
  binding: PublicationBinding,
  verified: VerifiedHostingSourceRecord[],
): Promise<CurrentHostingSources> {
  const intervals: RightsInterval[] = []
  const evidence: CurrentHostingSources['evidence'] = []
  const frozen = await readFrozenFinancialHostingBenefits(tx, verified)
  const administrative = await readCurrentHostingAdminRevisions(tx, verified)
  const noHosting = new Set(
    [...frozen]
      .filter(
        ([, entry]) =>
          entry.benefits.status === 'resolved' &&
          !entry.benefits.benefits.singlePlayer &&
          !entry.benefits.benefits.multiplayer,
      )
      .map(([id]) => id),
  )
  const financial = await readStoredFinancialHostingProofs(
      tx,
      binding.accountId,
      verified
        .filter(
          ({ snapshot }) =>
            snapshot.definition.authority.kind !== 'entitlement' ||
            !noHosting.has(snapshot.definition.authority.entitlementId),
        )
        .map((row) => row.snapshot),
    ),
    financialLeases: CurrentHostingSources['financialLeases'] = []
  for (const { head, snapshot } of verified) {
    const resolution = snapshot.resolution,
      definition = snapshot.definition
    let status = resolution.status
    const authority = definition.authority
    const knownNegative =
      authority.kind === 'entitlement' &&
      noHosting.has(authority.entitlementId) &&
      resolution.status === 'resolved' &&
      resolution.intervals.length === 0
    if (
      (definition.source.kind === 'purchase' || definition.source.kind === 'subscription') &&
      !knownNegative
    ) {
      const dependency = snapshot.dependencies.find(
        (item) =>
          item.kind === FINANCIAL_HOSTING_NORMALIZER.kind &&
          item.id === FINANCIAL_HOSTING_NORMALIZER.id,
      )
      if (
        dependency?.version !== FINANCIAL_HOSTING_NORMALIZER.version ||
        dependency.hash !== FINANCIAL_HOSTING_NORMALIZER.hash
      )
        status = 'review'
    }
    if (
      resolution.status === 'resolved' &&
      authority.kind === 'entitlement' &&
      authority.origin.kind !== 'manual' &&
      !(noHosting.has(authority.entitlementId) && resolution.intervals.length === 0)
    ) {
      const dependency = snapshot.dependencies.find(
        (entry) => entry.kind === 'admin' && entry.id === authority.entitlementId,
      )
      const current = administrative.get(authority.entitlementId)
      if (current === null || current === undefined || dependency?.version !== current)
        status = 'review'
    }
    if (resolution.status === 'resolved' && status === 'resolved') {
      const money = snapshot.dependencies.filter((entry) => entry.kind === 'payments')
      if (definition.source.kind === 'purchase' || definition.source.kind === 'subscription') {
        const authority = definition.authority
        const benefits =
          authority.kind === 'entitlement'
            ? frozen.get(authority.entitlementId)?.benefits
            : undefined
        const proof =
          authority.kind === 'entitlement' && authority.origin.kind !== 'manual'
            ? financial.get(financialProofKey(authority.origin.kind, authority.origin.id))
            : undefined
        const dependency = money[0]
        if (
          benefits?.status !== 'resolved' ||
          resolution.intervals.some(
            (window) =>
              (window.benefits.singlePlayer && !benefits.benefits.singlePlayer) ||
              (window.benefits.multiplayer && !benefits.benefits.multiplayer),
          )
        )
          status = 'review'
        else if (!benefits.benefits.singlePlayer && !benefits.benefits.multiplayer) {
          // Verified immutable absence of a benefit is a known denial, independent of money freshness.
          // The preceding subset check forbids reusing a positive window with this negative proof.
        } else if (
          !proof ||
          money.length !== 1 ||
          !dependency ||
          authority.kind !== 'entitlement' ||
          dependency.id !== authority.origin.id ||
          dependency.version !== proof.sourceVersion ||
          dependency.hash !== proof.snapshotHash
        )
          status = 'review'
        else
          financialLeases.push({
            sourceKind: head.sourceKind,
            sourceId: head.sourceId,
            observedAt: proof.observedAt,
            expiresAt: proof.expiresAt,
          })
      } else if (money.length) status = 'review' // An unsupported financial dependency is not independent manual/license authority.
    }
    // A review or zero snapshot never falls back to a previous positive version.
    if (resolution.status === 'resolved' && status === 'resolved') {
      for (const window of resolution.intervals)
        intervals.push({
          ...window,
          sourceId: hostingSourceIntervalId(snapshot.definition.source),
          sourceVersion: snapshot.sourceVersion,
        })
    }
    evidence.push({
      sourceKind: head.sourceKind,
      sourceId: head.sourceId,
      sourceVersion: snapshot.sourceVersion,
      eventId: snapshot.eventId,
      snapshotHash: head.snapshotHash,
      status,
    })
  }
  return { intervals, evidence, eventIds: evidence.map((row) => row.eventId), financialLeases }
}
const headStamp = (head: typeof heads.$inferSelect) => ({
  ...head,
  createdAt: head.createdAt.toISOString(),
  updatedAt: head.updatedAt.toISOString(),
})
