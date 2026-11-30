import { afterAll, beforeAll, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import {
  HostingSourceConflictError,
  type HostingSourceProposal,
  type HostingSourceSnapshot,
  HostingSourceUnavailableError,
  hostingSourceSnapshotHash,
  prepareHostingSourceSnapshot,
} from '../../../members/src/domain/studio/hosting-source-state'
import { lockBillingAccount } from '../../../members/src/infrastructure/persistence/drizzle/billing-owner-lock'
import { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import { hostingOutbox } from '../../../members/src/infrastructure/persistence/drizzle/hosting-schema'
import { readCurrentHostingSources } from '../../../members/src/infrastructure/persistence/drizzle/hosting-source.reader'
import { DrizzleHostingSourceStore } from '../../../members/src/infrastructure/persistence/drizzle/hosting-source.store'
import {
  studioHostingSourceHeads as heads,
  studioHostingSourceSnapshots as snapshots,
} from '../../../members/src/infrastructure/persistence/drizzle/hosting-source-schema'
import { sql } from '../../../members/tests/drizzle-operators'
import { hostingSourceProposal } from '../../../members/tests/fakes/hosting-source'
import { applyMembersHistory } from '../helpers/members-history'
import { createMultiplayerRig } from '../helpers/rig'
import { sqlRejection } from '../helpers/sql-error'

let rig: Awaited<ReturnType<typeof createMultiplayerRig>>,
  connection: ReturnType<typeof createDbConnection>,
  other: ReturnType<typeof createDbConnection>
const clock = () => new Date('2026-11-30T12:00:00.000Z')
beforeAll(async () => {
  rig = await createMultiplayerRig()
  try {
    await applyMembersHistory(rig.db.sql)
    const url = assertDisposableEnvironment(process.env).databaseUrl
    connection = createDbConnection(url, { max: 3 })
    other = createDbConnection(url, { max: 2 })
    await rig.db.sql.unsafe(`create function members.test_normalized_outbox_failure() returns trigger language plpgsql as $$
      begin
        if NEW.kind='studio.hosting-source-changed' and NEW.aggregate_id::text=current_setting('mp.test.fail_source_outbox',true) then
          raise exception 'Controlled normalized outbox failure' using errcode='23514',constraint='test_normalized_outbox_failure';
        end if;
        return NEW;
      end; $$;
      create trigger test_normalized_outbox_failure before insert on members.hosting_outbox
        for each row execute function members.test_normalized_outbox_failure();`)
  } catch (error) {
    await Promise.all([connection?.close(), other?.close()])
    await rig.dispose()
    throw error
  }
}, 60_000)
afterAll(async () => {
  try {
    await Promise.all([connection?.close(), other?.close()])
  } finally {
    await rig?.dispose()
  }
})
const context = (proposal: HostingSourceProposal) => ({
  accountId: proposal.definition.accountId,
  source: proposal.definition.source,
})
const write = (proposal: HostingSourceProposal, db = connection) =>
  db.db.transaction((tx) =>
    new DrizzleHostingSourceStore(tx, context(proposal), clock).write(proposal),
  )
const read = (proposal: HostingSourceProposal) =>
  connection.db.transaction((tx) =>
    new DrizzleHostingSourceStore(tx, context(proposal), clock).read(),
  )
function next(proposal: HostingSourceProposal, version: number): HostingSourceProposal {
  const result = structuredClone(proposal)
  result.dependencies = result.dependencies.map((entry) =>
    entry.kind === 'payments'
      ? { ...entry, version, hash: String(version).padStart(64, '0') }
      : entry,
  )
  return result
}
function row(snapshot: HostingSourceSnapshot) {
  return {
    sourceKind: snapshot.definition.source.kind,
    sourceId: snapshot.definition.source.id,
    sourceVersion: snapshot.sourceVersion,
    eventId: snapshot.eventId,
    accountId: snapshot.definition.accountId,
    definitionHash: snapshot.definitionHash,
    dependencyHash: snapshot.dependencyHash,
    contentHash: snapshot.contentHash,
    snapshotHash: hostingSourceSnapshotHash(snapshot),
    status: snapshot.resolution.status,
    snapshot,
    recordedAt: new Date(snapshot.recordedAt),
  }
}
async function rejected(operation: Promise<unknown>) {
  try {
    await operation
  } catch (error) {
    if (error instanceof Error) return error
    throw error
  }
  throw new Error('Controlled invalid source operation was accepted')
}
async function counts(proposal: HostingSourceProposal) {
  const id = proposal.definition.source.id
  const [result] = await rig.db.sql<{ heads: number; snapshots: number; events: number }[]>`
    select (select count(*)::int from members.studio_hosting_source_heads where source_id=${id}) as heads,
      (select count(*)::int from members.studio_hosting_source_snapshots where source_id=${id}) as snapshots,
      (select count(*)::int from members.hosting_outbox where payload#>>'{source,id}'=${id}) as events`
  return result
}

test('current source persists a complete newer zero snapshot, immutable history and bounded outbox references', async () => {
  const proposal = hostingSourceProposal(),
    first = await write(proposal),
    empty = next(proposal, 2)
  empty.resolution = { status: 'resolved', effectiveAt: clock().toISOString(), intervals: [] }
  const second = await write(empty),
    current = await read(proposal)
  expect(first.outcome).toBe('changed')
  expect(second.snapshot.sourceVersion).toBe(2)
  expect(current?.sourceVersion).toBe(2)
  expect(current?.resolution).toEqual(empty.resolution)
  expect(await counts(proposal)).toEqual({ heads: 1, snapshots: 2, events: 2 })
  const [event] = await rig.db
    .sql`select payload from members.hosting_outbox where event_id=${second.snapshot.eventId}`
  expect(event?.payload).toMatchObject({
    sourceVersion: 2,
    snapshotHash: second.snapshotHash,
    status: 'resolved',
  })
  expect(JSON.stringify(event?.payload).length).toBeLessThan(1024)
  expect('intervals' in event!.payload).toBe(false)
})

test('two actual connections serialize the same input without duplicate revisions or delivery events', async () => {
  const proposal = hostingSourceProposal()
  const results = await Promise.all([write(proposal), write(proposal, other)])
  expect(results.map((entry) => entry.outcome).sort()).toEqual(['changed', 'unchanged'])
  expect(results[0]?.snapshot.eventId).toBe(results[1]!.snapshot.eventId)
  expect(await counts(proposal)).toEqual({ heads: 1, snapshots: 1, events: 1 })
})

test('read verifies the actual canonical snapshot hash instead of trusting coherently declared SQL metadata', async () => {
  const proposal = hostingSourceProposal()
  const snapshot = prepareHostingSourceSnapshot(
    proposal,
    null,
    randomUUID(),
    clock().toISOString(),
  ).snapshot
  await connection.db.transaction(async (tx) => {
    const { recordedAt, snapshot: body, ...metadata } = row(snapshot)
    const altered = { ...metadata, snapshotHash: 'f'.repeat(64) }
    await tx.insert(snapshots).values({ ...altered, recordedAt, snapshot: body })
    await tx.insert(heads).values({
      ...altered,
      beneficiaryProfileId: null,
      createdAt: recordedAt,
      updatedAt: recordedAt,
    })
    await tx.insert(hostingOutbox).values({
      eventId: snapshot.eventId,
      aggregateId: proposal.definition.accountId,
      aggregateVersion: 1,
      kind: 'studio.hosting-source-changed',
      createdAt: recordedAt,
      availableAt: recordedAt,
      payloadHash: 'e'.repeat(64),
      payload: {
        version: 1,
        accountId: proposal.definition.accountId,
        source: proposal.definition.source,
        sourceVersion: 1,
        snapshotHash: altered.snapshotHash,
        status: snapshot.resolution.status,
      },
    })
  })
  expect(await rejected(read(proposal))).toBeInstanceOf(HostingSourceConflictError)
  const target = {
    publicationId: randomUUID(),
    revision: 'a'.repeat(64),
    accountId: proposal.definition.accountId,
    profileId: randomUUID(),
    audience: 'kids' as const,
    ownershipVersion: 1,
    space: { kind: 'public' as const, id: null },
  }
  expect(
    await rejected(connection.db.transaction((tx) => readCurrentHostingSources(tx, target))),
  ).toBeInstanceOf(HostingSourceUnavailableError)
})

test('concurrent different financial versions cannot move a dependency backwards', async () => {
  const proposal = hostingSourceProposal()
  await write(proposal)
  const results = await Promise.allSettled([
    write(next(proposal, 2)),
    write(next(proposal, 3), other),
  ])
  for (const result of results)
    if (result.status === 'rejected')
      expect(result.reason).toBeInstanceOf(HostingSourceConflictError)
  const current = await read(proposal)
  expect(current?.dependencies.find((entry) => entry.kind === 'payments')?.version).toBe(3)
  const total = await counts(proposal)
  expect(total?.heads).toBe(1)
  expect(total?.snapshots).toBe(total!.events)
  expect(total?.snapshots).toBeGreaterThanOrEqual(2)
  expect(total?.snapshots).toBeLessThanOrEqual(3)
})

test('review preserves known authority and rejects an older paid candidate after temporary unavailability', async () => {
  const proposal = next(hostingSourceProposal(), 7)
  await write(proposal)
  const review = structuredClone(proposal)
  review.dependencies = review.dependencies.map((entry) =>
    entry.kind === 'payments' ? { ...entry, version: null, hash: 'e'.repeat(64) } : entry,
  )
  review.resolution = { status: 'review', reason: 'financial-proof-unavailable' }
  await write(review)
  const pending = await read(proposal)
  expect(pending?.sourceVersion).toBe(2)
  expect(pending?.resolution).toEqual(review.resolution)
  expect(pending?.watermarks.find((entry) => entry.kind === 'payments')?.version).toBe(7)
  expect(await rejected(write(next(proposal, 6)))).toBeInstanceOf(HostingSourceConflictError)
  const original = prepareHostingSourceSnapshot(
    next(proposal, 6),
    null,
    randomUUID(),
    clock().toISOString(),
  ).snapshot
  const forged = { ...original, sourceVersion: 3 }
  expect(
    (
      await sqlRejection(
        connection.db.transaction((tx) => tx.insert(snapshots).values(row(forged))),
      )
    ).constraint,
  ).toBe('studio_hosting_source_authority_version')
  const recovered = await write(proposal)
  expect(recovered.snapshot.sourceVersion).toBe(3)
  expect(recovered.snapshot.dependencies.find((entry) => entry.kind === 'payments')?.version).toBe(
    7,
  )
})

test('an unknown authority cannot remove a watermark even through direct SQL', async () => {
  const proposal = next(hostingSourceProposal(), 7)
  await write(proposal)
  const review = structuredClone(proposal)
  review.dependencies = review.dependencies.map((entry) =>
    entry.kind === 'payments' ? { ...entry, version: null, hash: 'e'.repeat(64) } : entry,
  )
  review.resolution = { status: 'review', reason: 'financial-proof-unavailable' }
  const unknown = prepareHostingSourceSnapshot(
    review,
    null,
    randomUUID(),
    clock().toISOString(),
  ).snapshot
  const forged = { ...unknown, sourceVersion: 2 }
  expect(
    (
      await sqlRejection(
        connection.db.transaction((tx) => tx.insert(snapshots).values(row(forged))),
      )
    ).constraint,
  ).toBe('studio_hosting_source_watermark')
  expect((await read(proposal))?.sourceVersion).toBe(1)
})

test('SQL also rejects positive manual intervals when the declared admin history is known empty', async () => {
  const proposal = hostingSourceProposal()
  const snapshot = prepareHostingSourceSnapshot(
    proposal,
    null,
    randomUUID(),
    clock().toISOString(),
  ).snapshot
  const actual = snapshot.definition.authority
  if (actual.kind !== 'entitlement') throw new Error('Expected controlled entitlement')
  snapshot.definition.source = { kind: 'manual', id: `entitlement-admin:${actual.entitlementId}` }
  snapshot.definition.dependencyKeys = snapshot.definition.dependencyKeys.filter(
    (entry) => entry.kind !== 'payments',
  )
  snapshot.dependencies = snapshot.dependencies.filter((entry) => entry.kind !== 'payments')
  snapshot.watermarks = snapshot.watermarks.filter((entry) => entry.kind !== 'payments')
  expect(
    (
      await sqlRejection(
        connection.db.transaction((tx) => tx.insert(snapshots).values(row(snapshot))),
      )
    ).constraint,
  ).toBe('studio_hosting_source_empty_admin')
})

test('orphan snapshot or missing outbox fails at commit and leaves no partial state', async () => {
  const proposal = hostingSourceProposal()
  const snapshot = prepareHostingSourceSnapshot(
    proposal,
    null,
    randomUUID(),
    clock().toISOString(),
  ).snapshot
  expect(
    (
      await sqlRejection(
        connection.db.transaction((tx) => tx.insert(snapshots).values(row(snapshot))),
      )
    ).constraint,
  ).toBe('studio_hosting_source_head_required')
  expect(await counts(proposal)).toEqual({ heads: 0, snapshots: 0, events: 0 })
  const result = await sqlRejection(
    connection.db.transaction(async (tx) => {
      await tx.insert(snapshots).values(row(snapshot))
      const { snapshot: _body, recordedAt, ...metadata } = row(snapshot)
      await tx.insert(heads).values({
        ...metadata,
        beneficiaryProfileId: null,
        createdAt: recordedAt,
        updatedAt: recordedAt,
      })
    }),
  )
  expect(result.constraint).toBe('studio_hosting_source_outbox_required')
  expect(await counts(proposal)).toEqual({ heads: 0, snapshots: 0, events: 0 })
})

test('actual outbox insertion failure rolls back head, history and delivery then permits a complete retry', async () => {
  const proposal = hostingSourceProposal()
  const failure = await sqlRejection(
    connection.db.transaction(async (tx) => {
      await tx.execute(
        sql`select set_config('mp.test.fail_source_outbox',${proposal.definition.accountId},true)`,
      )
      await new DrizzleHostingSourceStore(tx, context(proposal), clock).write(proposal)
    }),
  )
  expect(failure.constraint).toBe('test_normalized_outbox_failure')
  expect(await counts(proposal)).toEqual({ heads: 0, snapshots: 0, events: 0 })
  await write(proposal)
  expect(await counts(proposal)).toEqual({ heads: 1, snapshots: 1, events: 1 })
})

test('caller failure after the source write rolls back the complete caller transaction', async () => {
  const proposal = hostingSourceProposal()
  const error = await rejected(
    connection.db.transaction(async (tx) => {
      await new DrizzleHostingSourceStore(tx, context(proposal), clock).write(proposal)
      throw new Error('Controlled caller rollback')
    }),
  )
  expect(error.message).toBe('Controlled caller rollback')
  expect(await counts(proposal)).toEqual({ heads: 0, snapshots: 0, events: 0 })
})

test('same source cannot move owner or original definition and its persisted history is immutable', async () => {
  const proposal = hostingSourceProposal(),
    first = await write(proposal)
  const forged = next(proposal, 2)
  forged.definition.accountId = randomUUID()
  expect(await rejected(write(forged))).toBeInstanceOf(HostingSourceConflictError)
  expect(
    (
      await sqlRejection(
        rig.db
          .sql`update members.studio_hosting_source_heads set account_id=${forged.definition.accountId} where event_id=${first.snapshot.eventId}`,
      )
    ).constraint,
  ).toBe('studio_hosting_source_definition')
  expect(
    (
      await sqlRejection(
        rig.db
          .sql`delete from members.studio_hosting_source_heads where event_id=${first.snapshot.eventId}`,
      )
    ).constraint,
  ).toBe('studio_hosting_source_head_immutable')
  for (const operation of [
    rig.db
      .sql`update members.studio_hosting_source_snapshots set snapshot_hash=${'c'.repeat(64)} where event_id=${first.snapshot.eventId}`,
    rig.db
      .sql`delete from members.studio_hosting_source_snapshots where event_id=${first.snapshot.eventId}`,
  ])
    expect((await sqlRejection(operation)).constraint).toBe(
      'studio_hosting_source_history_immutable',
    )
  expect(await counts(proposal)).toEqual({ heads: 1, snapshots: 1, events: 1 })
})

test('outbox references cannot be rewritten or removed before delivery; worker bookkeeping and delivered cleanup remain allowed', async () => {
  const proposal = hostingSourceProposal(),
    result = await write(proposal),
    id = result.snapshot.eventId
  for (const operation of [
    rig.db
      .sql`update members.hosting_outbox set payload=jsonb_set(payload,'{sourceVersion}','99') where event_id=${id}`,
    rig.db.sql`update members.hosting_outbox set kind='another.event' where event_id=${id}`,
    rig.db.sql`delete from members.hosting_outbox where event_id=${id}`,
  ])
    expect((await sqlRejection(operation)).constraint).toBe(
      'studio_hosting_source_delivery_immutable',
    )
  await rig.db
    .sql`update members.hosting_outbox set attempts=attempts+1,delivered_at=now() where event_id=${id}`
  await rig.db.sql`delete from members.hosting_outbox where event_id=${id}`
  expect((await read(proposal))?.eventId).toBe(id)
})

test('an actual account deletion fence is terminal while ownership history remains retained', async () => {
  const proposal = hostingSourceProposal()
  await write(proposal)
  await rig.db
    .sql`insert into members.account_deletion_fences(account_id,created_at) values(${proposal.definition.accountId},now())`
  expect(await rejected(write(next(proposal, 2)))).toBeInstanceOf(Error)
  expect(await counts(proposal)).toEqual({ heads: 1, snapshots: 1, events: 1 })
  const nextSnapshot = prepareHostingSourceSnapshot(
    next(proposal, 2),
    null,
    randomUUID(),
    clock().toISOString(),
  ).snapshot
  expect(
    (
      await sqlRejection(
        connection.db.transaction((tx) => tx.insert(snapshots).values(row(nextSnapshot))),
      )
    ).constraint,
  ).toBe('studio_hosting_source_deleted')
})

test('input and scoped identity are copied before awaits and the actual clock is read after the account lock', async () => {
  const proposal = hostingSourceProposal(),
    original = structuredClone(proposal)
  let release: () => void = () => {},
    acquired: () => void = () => {}
  const held = new Promise<void>((resolve) => {
    acquired = resolve
  })
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  const locker = other.db.transaction(async (tx) => {
    await lockBillingAccount(tx, proposal.definition.accountId)
    acquired()
    await gate
  })
  await held
  let operationTime = clock()
  let started: () => void = () => {}
  const began = new Promise<void>((resolve) => {
    started = resolve
  })
  const pending = connection.db.transaction((tx) => {
    const scope = context(original),
      store = new DrizzleHostingSourceStore(tx, scope, () => operationTime)
    scope.source.id = 'mutated-after-construction'
    const work = store.write(proposal)
    proposal.definition.accountId = randomUUID()
    proposal.dependencies.forEach((entry) => {
      entry.version = 999
      entry.hash = 'f'.repeat(64)
    })
    started()
    return work
  })
  await began
  operationTime = new Date('2026-12-01T12:00:00.000Z')
  release()
  await locker
  const result = await pending
  expect(result.snapshot.definition.accountId).toBe(original.definition.accountId)
  expect(result.snapshot.dependencies.find((entry) => entry.kind === 'payments')?.version).toBe(1)
  expect(result.snapshot.recordedAt).toBe(operationTime.toISOString())
})
