import { createHash, randomUUID } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { type HostingSource, HostingSourceSchema } from '@sistemazero/core/multiplayer'
import { and, eq, sql } from 'drizzle-orm'
import {
  assertHostingSourceSnapshot,
  HostingSourceConflictError,
  HostingSourceProposalSchema,
  hostingSourceSnapshotHash,
  prepareHostingSourceSnapshot,
} from '../../../domain/studio/hosting-source-state'
import { lockBillingAccount } from './billing-owner-lock'
import type { Database } from './db'
import { hostingOutbox } from './hosting-schema'
import {
  studioHostingSourceHeads as heads,
  studioHostingSourceSnapshots as snapshots,
} from './hosting-source-schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
export const NORMALIZED_HOSTING_SOURCE_EVENT = 'studio.hosting-source-changed'

/**
 * Local storage capability inside a caller's real transaction, never a public source-write API.
 * The owning application must supply a verified account/source and current authority, not a body
 * claiming ownership. SQL/history integrity does not authenticate financial or institutional facts.
 */
export class DrizzleHostingSourceStore {
  private readonly accountId: string
  private readonly source: HostingSource
  constructor(
    private readonly db: Transaction,
    context: { accountId: string; source: HostingSource },
    private readonly clock: () => Date,
  ) {
    this.accountId = IdentityUuidSchema.parse(context.accountId)
    this.source = HostingSourceSchema.parse(context.source)
  }

  async read() {
    await this.lock()
    return this.current()
  }

  async write(rawProposal: unknown) {
    // Copy all input before waiting for account/source locks.
    const parsed = HostingSourceProposalSchema.safeParse(rawProposal)
    if (!parsed.success) throw new HostingSourceConflictError()
    const proposal = parsed.data
    if (
      proposal.definition.accountId !== this.accountId ||
      canonicalJson(proposal.definition.source) !== canonicalJson(this.source)
    )
      throw new HostingSourceConflictError()
    await this.lock()
    const previous = await this.current()
    const now = new Date(this.clock().getTime())
    if (
      !Number.isFinite(now.getTime()) ||
      now.getUTCFullYear() < 100 ||
      now.getUTCFullYear() > 9999 ||
      (previous && now.getTime() < Date.parse(previous.recordedAt))
    )
      throw new HostingSourceConflictError()
    const result = prepareHostingSourceSnapshot(proposal, previous, randomUUID(), now.toISOString())
    const snapshot = result.snapshot,
      snapshotHash = hostingSourceSnapshotHash(snapshot)
    if (result.outcome === 'unchanged') return { ...result, snapshotHash }
    const values = {
      sourceKind: this.source.kind,
      sourceId: this.source.id,
      sourceVersion: snapshot.sourceVersion,
      eventId: snapshot.eventId,
      accountId: this.accountId,
      definitionHash: snapshot.definitionHash,
      dependencyHash: snapshot.dependencyHash,
      contentHash: snapshot.contentHash,
      snapshotHash,
      status: snapshot.resolution.status,
    }
    await this.db.insert(snapshots).values({ ...values, snapshot, recordedAt: now })
    const head = {
      ...values,
      beneficiaryProfileId:
        snapshot.definition.beneficiary.kind === 'profile'
          ? snapshot.definition.beneficiary.profileId
          : null,
      updatedAt: now,
    }
    if (previous)
      await this.db
        .update(heads)
        .set(head)
        .where(and(eq(heads.sourceKind, this.source.kind), eq(heads.sourceId, this.source.id)))
    else await this.db.insert(heads).values({ ...head, createdAt: now })
    const payload = {
      version: 1,
      accountId: this.accountId,
      source: this.source,
      sourceVersion: snapshot.sourceVersion,
      snapshotHash,
      status: snapshot.resolution.status,
    }
    await this.db.insert(hostingOutbox).values({
      eventId: snapshot.eventId,
      aggregateId: this.accountId,
      aggregateVersion: snapshot.sourceVersion,
      kind: NORMALIZED_HOSTING_SOURCE_EVENT,
      payload,
      payloadHash: createHash('sha256').update(canonicalJson(payload)).digest('hex'),
      createdAt: now,
      availableAt: now,
    })
    return { ...result, snapshotHash }
  }

  private async lock() {
    await this.db.execute(sql`set local lock_timeout='1500ms'`)
    await this.db.execute(sql`set local statement_timeout='5000ms'`)
    await lockBillingAccount(this.db, this.accountId)
    await this.db.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`members-hosting-source:${this.source.kind}:${this.source.id}`},0))`,
    )
  }

  private async current() {
    const [row] = await this.db
      .select({ head: heads, record: snapshots })
      .from(heads)
      .innerJoin(
        snapshots,
        and(
          eq(snapshots.sourceKind, heads.sourceKind),
          eq(snapshots.sourceId, heads.sourceId),
          eq(snapshots.sourceVersion, heads.sourceVersion),
        ),
      )
      .where(and(eq(heads.sourceKind, this.source.kind), eq(heads.sourceId, this.source.id)))
      .for('update')
    if (!row) return null
    return verifyHostingSourceRecord(row.head, row.record, {
      accountId: this.accountId,
      source: this.source,
    })
  }
}

/** Checks real persisted rows against the caller's trusted scope; a body cannot supply that scope. */
export function verifyHostingSourceRecord(
  head: typeof heads.$inferSelect,
  record: typeof snapshots.$inferSelect,
  context: { accountId: string; source: HostingSource },
) {
  const snapshot = assertHostingSourceSnapshot(record.snapshot)
  const expected = {
    accountId: context.accountId,
    sourceKind: context.source.kind,
    sourceId: context.source.id,
    sourceVersion: snapshot.sourceVersion,
    eventId: snapshot.eventId,
    definitionHash: snapshot.definitionHash,
    dependencyHash: snapshot.dependencyHash,
    contentHash: snapshot.contentHash,
    snapshotHash: hostingSourceSnapshotHash(snapshot),
    status: snapshot.resolution.status,
  }
  const profileId =
    snapshot.definition.beneficiary.kind === 'profile'
      ? snapshot.definition.beneficiary.profileId
      : null
  if (
    snapshot.definition.accountId !== context.accountId ||
    canonicalJson(snapshot.definition.source) !== canonicalJson(context.source) ||
    record.recordedAt.toISOString() !== snapshot.recordedAt ||
    head.updatedAt.toISOString() !== snapshot.recordedAt ||
    head.beneficiaryProfileId !== profileId
  )
    throw new HostingSourceConflictError()
  for (const [field, value] of Object.entries(expected))
    if (
      !(field in head) ||
      !(field in record) ||
      Reflect.get(head, field) !== value ||
      Reflect.get(record, field) !== value
    )
      throw new HostingSourceConflictError()
  return snapshot
}
