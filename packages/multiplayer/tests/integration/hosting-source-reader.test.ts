import { afterAll, beforeAll, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations/content-fingerprint'
import type { PublicationBinding } from '@sistemazero/core/multiplayer'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { EntitlementAggregate } from '../../../members/src/domain/entitlement/entitlement.aggregate'
import { HostingSourceUnavailableError } from '../../../members/src/domain/studio/hosting-source-state'
import { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementRepository } from '../../../members/src/infrastructure/persistence/drizzle/entitlement.repository'
import { DrizzleHostingFinancialTargets } from '../../../members/src/infrastructure/persistence/drizzle/hosting-financial-targets.repository'
import {
  MAX_CURRENT_HOSTING_SOURCE_BYTES,
  readCurrentHostingSources,
} from '../../../members/src/infrastructure/persistence/drizzle/hosting-source.reader'
import { DrizzleHostingSourceStore } from '../../../members/src/infrastructure/persistence/drizzle/hosting-source.store'
import { DrizzleStudioHostingPolicyRepository } from '../../../members/src/infrastructure/persistence/drizzle/studio-hosting-policy.repository'
import { hostingSourceProposal } from '../../../members/tests/fakes/hosting-source'
import { createHostingFactsFixture } from '../helpers/hosting-facts'
import { applyMembersHistory } from '../helpers/members-history'
import { createMultiplayerRig } from '../helpers/rig'

let rig: Awaited<ReturnType<typeof createMultiplayerRig>>,
  connection: ReturnType<typeof createDbConnection>
beforeAll(async () => {
  rig = await createMultiplayerRig()
  try {
    await applyMembersHistory(rig.db.sql)
    connection = createDbConnection(assertDisposableEnvironment(process.env).databaseUrl, {
      max: 3,
    })
  } catch (error) {
    await connection?.close()
    await rig.dispose()
    throw error
  }
}, 60_000)
afterAll(async () => {
  try {
    await connection?.close()
  } finally {
    await rig?.dispose()
  }
})
const at = () => new Date('2027-01-15T00:00:00.000Z')
function binding(): PublicationBinding {
  return {
    publicationId: randomUUID(),
    revision: 'a'.repeat(64),
    accountId: randomUUID(),
    profileId: randomUUID(),
    audience: 'kids',
    ownershipVersion: 1,
    space: { kind: 'public', id: null },
  }
}
async function rejected(work: Promise<unknown>) {
  try {
    await work
  } catch (error) {
    if (error instanceof Error) return error
    throw error
  }
  throw new Error('Controlled unavailable source was accepted')
}
const read = (input: PublicationBinding) =>
  connection.db.transaction((tx) => readCurrentHostingSources(tx, input))

test('a normalized positive financial source without actual current financial evidence cannot authorize, while an independent source can', async () => {
  const target = binding(),
    proposal = hostingSourceProposal(),
    policies = new DrizzleStudioHostingPolicyRepository(connection.db)
  proposal.definition.accountId = target.accountId
  if (proposal.definition.authority.kind !== 'entitlement')
    throw new Error('Controlled entitlement missing')
  proposal.definition.authority.ownerId = target.accountId
  await connection.db.transaction((tx) =>
    new DrizzleHostingSourceStore(
      tx,
      { accountId: target.accountId, source: proposal.definition.source },
      () => new Date('2026-11-30T12:00:00Z'),
    ).write(proposal),
  )
  expect((await read(target)).intervals).toEqual([])
  expect((await policies.resolve(target, at)).multiplayer).toMatchObject({
    allowed: false,
    reason: 'SERVICE_UNAVAILABLE',
    effectiveEnd: null,
  })
  await createHostingFactsFixture(connection)(target, { capability: 'both' })
  expect((await policies.resolve(target, at)).multiplayer.allowed).toBe(true)
})

test('new confirmed zero is authoritative even with an older positive interval still present', async () => {
  const target = binding(),
    facts = createHostingFactsFixture(connection),
    policies = new DrizzleStudioHostingPolicyRepository(connection.db)
  const first = await facts(target, { capability: 'both' })
  const source = first.snapshot.definition.source
  await rig.db
    .sql`insert into members.studio_hosting_intervals(id,account_id,profile_id,source_kind,source_id,source_version,
    capability,starts_at,ends_at,status,evidence_hash,created_at)
    values(${randomUUID()},${target.accountId},${target.profileId},${source.kind},${source.id},1,'multiplayer',
      '2027-01-01T00:00:00Z','2027-02-01T00:00:00Z','confirmed',${'a'.repeat(64)},now())`
  expect((await policies.resolve(target, at)).multiplayer.allowed).toBe(true)
  const empty = await facts(target, { id: first.sourceId, version: 2, empty: true })
  // The old maximum-positive-interval query still finds its old row, but it is not authority.
  const legacy = await rig.db.sql`select source_version from members.studio_hosting_intervals i
    where profile_id=${target.profileId} and not exists(select 1 from members.studio_hosting_intervals newer
      where newer.profile_id=i.profile_id and newer.source_kind=i.source_kind and newer.source_id=i.source_id and newer.source_version>i.source_version)`
  expect(legacy).toHaveLength(1)
  const decision = await policies.resolve(target, at)
  expect(decision.multiplayer.allowed).toBe(false)
  expect(decision.individual.allowed).toBe(false)
  expect(decision.multiplayer.rightsEpoch).toBe(2)
  const [stored] = await rig.db
    .sql`select interval_ids,source_event_ids from members.studio_hosting_projection where profile_id=${target.profileId}`
  expect(stored?.interval_ids).toEqual([])
  expect(stored?.source_event_ids).toEqual([empty.snapshot.eventId])
})

test('review does not become expiry or reuse old windows and an independent confirmed license still covers the author', async () => {
  const target = binding(),
    facts = createHostingFactsFixture(connection),
    policies = new DrizzleStudioHostingPolicyRepository(connection.db)
  const first = await facts(target, { capability: 'both' })
  await policies.resolve(target, at)
  await facts(target, { id: first.sourceId, review: true })
  const pending = await policies.resolve(target, at)
  expect(pending.multiplayer).toMatchObject({
    allowed: false,
    reason: 'SERVICE_UNAVAILABLE',
    effectiveEnd: null,
  })
  expect(pending.individual).toMatchObject({
    allowed: false,
    reason: 'SERVICE_UNAVAILABLE',
    effectiveEnd: null,
  })
  await facts(target, { kind: 'manual', capability: 'single-player' })
  const mixed = await policies.resolve(target, at)
  expect(mixed.individual.allowed).toBe(true)
  expect(mixed.multiplayer).toMatchObject({
    allowed: false,
    reason: 'SERVICE_UNAVAILABLE',
    effectiveEnd: null,
  })
  await facts(target, { kind: 'institution', capability: 'both', endsAt: '2027-05-01T00:00:00Z' })
  const independent = await policies.resolve(target, at)
  expect(independent.multiplayer).toMatchObject({
    allowed: true,
    effectiveEnd: '2027-05-01T00:00:00.000Z',
  })
  expect(independent.individual.allowed).toBe(true)
})

test('account facts reach a new author profile without previous per-profile intervals or fanout', async () => {
  const original = binding(),
    facts = createHostingFactsFixture(connection),
    policies = new DrizzleStudioHostingPolicyRepository(connection.db)
  const source = await facts(original, { capability: 'both' })
  const future = { ...original, publicationId: randomUUID(), profileId: randomUUID() }
  const loaded = await read(future)
  expect(loaded.eventIds).toEqual([source.snapshot.eventId])
  expect((await policies.resolve(future, at)).multiplayer.allowed).toBe(true)
  const [legacy] = await rig.db
    .sql`select count(*)::int as count from members.studio_hosting_intervals where account_id=${original.accountId}`
  expect(legacy?.count).toBe(0)
})

test('profile-specific facts are not expanded to siblings or a different account', async () => {
  const original = binding(),
    facts = createHostingFactsFixture(connection),
    policies = new DrizzleStudioHostingPolicyRepository(connection.db)
  await facts(original, { beneficiary: 'profile', capability: 'both' })
  expect((await policies.resolve(original, at)).multiplayer.allowed).toBe(true)
  const sibling = { ...original, publicationId: randomUUID(), profileId: randomUUID() }
  expect((await read(sibling)).intervals).toEqual([])
  expect((await policies.resolve(sibling, at)).multiplayer.allowed).toBe(false)
  const foreign = { ...sibling, accountId: randomUUID(), profileId: randomUUID() }
  expect((await read(foreign)).eventIds).toEqual([])
})

test('cumulative interval budget is enforced across sources instead of only per snapshot', async () => {
  const target = binding()
  for (let producer = 0; producer < 2; producer++) {
    const proposal = hostingSourceProposal()
    proposal.definition.accountId = target.accountId
    if (proposal.definition.authority.kind !== 'entitlement')
      throw new Error('Controlled entitlement missing')
    proposal.definition.authority.ownerId = target.accountId
    proposal.resolution = {
      status: 'resolved',
      effectiveAt: '2027-01-01T00:00:00.000Z',
      intervals: Array.from({ length: 2049 }, (_, index) => ({
        startsAt: new Date(Date.UTC(2027, 0, 1) + index * 172800000).toISOString(),
        endsAt: new Date(Date.UTC(2027, 0, 2) + index * 172800000).toISOString(),
        benefits: { singlePlayer: true, multiplayer: true },
      })),
    }
    await connection.db.transaction((tx) =>
      new DrizzleHostingSourceStore(
        tx,
        { accountId: target.accountId, source: proposal.definition.source },
        () => new Date('2026-11-30T12:00:00Z'),
      ).write(proposal),
    )
  }
  expect(await rejected(read(target))).toBeInstanceOf(HostingSourceUnavailableError)
  expect(
    await rejected(new DrizzleHostingFinancialTargets(connection.db).list(target)),
  ).toBeInstanceOf(HostingSourceUnavailableError)
}, 60_000)

test('target discovery bounds total original entitlement bodies even when normalized records are small reviews', async () => {
  const target = binding()
  const entitlements = new DrizzleEntitlementRepository(connection.db)
  for (let index = 0; index < 2; index++) {
    const proposal = hostingSourceProposal()
    const authority = proposal.definition.authority
    if (authority.kind !== 'entitlement' || authority.origin.kind !== 'payment')
      throw new Error('Controlled payment origin missing')
    proposal.definition.accountId = target.accountId
    authority.ownerId = target.accountId
    // Oversized legacy storage, not a confirmed financial grant or an Auth proof.
    const snapshot = {
      offerId: randomUUID(),
      offerSlug: 'controlled-legacy-storage',
      productId: authority.productId,
      sku: 'controlled-storage',
      name: 'x'.repeat(2300000),
      kind: 'tool',
      accessType: 'course' as const,
      courseRef: 'controlled-storage',
      fulfillment: {
        accessType: 'course' as const,
        courseRef: 'controlled-storage',
        studioHosting: { version: 1 as const, singlePlayer: true, multiplayer: false },
      },
      resolvedAt: '2026-11-01T00:00:00.000Z',
    }
    authority.snapshotHash = await sha256Hex(canonicalJson(snapshot))
    const row = EntitlementAggregate.grant({
      id: authority.entitlementId,
      userId: target.accountId,
      productId: authority.productId,
      productKind: 'tool',
      accessType: 'course',
      courseRef: 'controlled-storage',
      offerId: snapshot.offerId,
      sourceKind: 'payment',
      sourceId: authority.origin.id,
      snapshot,
      grantedAt: new Date(snapshot.resolvedAt),
      idempotencyKey: randomUUID(),
    })
    await entitlements.save(row)
    proposal.resolution = { status: 'review', reason: 'financial-proof-unavailable' }
    await connection.db.transaction((tx) =>
      new DrizzleHostingSourceStore(
        tx,
        {
          accountId: target.accountId,
          source: proposal.definition.source,
        },
        () => new Date('2026-11-30T12:00:00.000Z'),
      ).write(proposal),
    )
  }
  expect(
    await rejected(new DrizzleHostingFinancialTargets(connection.db).list(target)),
  ).toBeInstanceOf(HostingSourceUnavailableError)
  expect(await rejected(read(target))).toBeInstanceOf(HostingSourceUnavailableError)
}, 60_000)

test('stored generated bytes bound total source loading even when every source is a valid empty snapshot', async () => {
  const target = binding()
  let total = 0,
    count = 0
  while (total <= MAX_CURRENT_HOSTING_SOURCE_BYTES && count < 32) {
    const proposal = hostingSourceProposal()
    proposal.definition.accountId = target.accountId
    if (proposal.definition.authority.kind !== 'entitlement')
      throw new Error('Controlled entitlement missing')
    proposal.definition.authority.ownerId = target.accountId
    for (let index = 0; index < 508; index++)
      proposal.definition.dependencyKeys.push({
        kind: 'benefits',
        id: `budget:${String(index).padStart(3, '0')}:${'🚀'.repeat(70)}`,
      })
    proposal.dependencies = proposal.definition.dependencyKeys.map((entry) => ({
      ...entry,
      version: entry.kind === 'admin' ? 0 : 1,
      hash: 'b'.repeat(64),
    }))
    proposal.resolution = {
      status: 'resolved',
      effectiveAt: '2027-01-01T00:00:00.000Z',
      intervals: [],
    }
    const result = await connection.db.transaction((tx) =>
      new DrizzleHostingSourceStore(
        tx,
        { accountId: target.accountId, source: proposal.definition.source },
        () => new Date('2026-11-30T12:00:00Z'),
      ).write(proposal),
    )
    const [size] = await rig.db.sql<
      { snapshot_bytes: number }[]
    >`select snapshot_bytes from members.studio_hosting_source_snapshots where event_id=${result.snapshot.eventId}`
    if (!size) throw new Error('Stored generated size missing')
    total += size.snapshot_bytes
    count++
  }
  expect(total).toBeGreaterThan(MAX_CURRENT_HOSTING_SOURCE_BYTES)
  expect(count).toBeLessThan(32)
  expect(await rejected(read(target))).toBeInstanceOf(HostingSourceUnavailableError)
  expect(
    await rejected(new DrizzleHostingFinancialTargets(connection.db).list(target)),
  ).toBeInstanceOf(HostingSourceUnavailableError)
  expect(
    await rig.db
      .sql`select profile_id from members.studio_hosting_projection where profile_id=${target.profileId}`,
  ).toHaveLength(0)
}, 60_000)
