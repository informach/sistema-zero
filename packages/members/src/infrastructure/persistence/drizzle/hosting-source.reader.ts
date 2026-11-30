import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import {
  type HostingSource,
  hostingSourceIntervalId,
  type PublicationBinding,
  PublicationBindingSchema,
  type RightsInterval,
} from '@sistemazero/core/multiplayer'
import { and, asc, eq, inArray, isNull, or } from 'drizzle-orm'
import { HostingSourceUnavailableError } from '../../../domain/studio/hosting-source-state'
import { lockBillingAccount } from './billing-owner-lock'
import type { Database } from './db'
import { verifyHostingSourceRecord } from './hosting-source.store'
import {
  studioHostingSourceHeads as heads,
  studioHostingSourceSnapshots as snapshots,
} from './hosting-source-schema'

export const MAX_CURRENT_HOSTING_SOURCES = 4096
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
}
type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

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
    return await readBounded(tx, binding)
  } catch (cause) {
    if (cause instanceof HostingSourceUnavailableError) throw cause
    const error = new HostingSourceUnavailableError()
    error.cause = cause
    throw error
  }
}
async function readBounded(
  tx: Transaction,
  binding: PublicationBinding,
): Promise<CurrentHostingSources> {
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
  if (!metadata.length) return { intervals: [], evidence: [], eventIds: [] }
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
  const intervals: RightsInterval[] = []
  const evidence: CurrentHostingSources['evidence'] = []
  for (const [index, row] of records.entries()) {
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
    const resolution = snapshot.resolution
    // A review or zero snapshot never falls back to a previous positive version.
    if (resolution.status === 'resolved') {
      if (intervals.length + resolution.intervals.length > 4096)
        throw new HostingSourceUnavailableError()
      for (const window of resolution.intervals)
        intervals.push({
          ...window,
          sourceId: hostingSourceIntervalId(snapshot.definition.source),
          sourceVersion: snapshot.sourceVersion,
        })
    }
    evidence.push({
      sourceKind: row.head.sourceKind,
      sourceId: row.head.sourceId,
      sourceVersion: snapshot.sourceVersion,
      eventId: snapshot.eventId,
      snapshotHash: row.head.snapshotHash,
      status: resolution.status,
    })
  }
  return { intervals, evidence, eventIds: evidence.map((row) => row.eventId) }
}
const headStamp = (head: typeof heads.$inferSelect) => ({
  ...head,
  createdAt: head.createdAt.toISOString(),
  updatedAt: head.updatedAt.toISOString(),
})
