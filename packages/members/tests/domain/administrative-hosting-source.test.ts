import { expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { legacyHostingSnapshotHash } from '@sistemazero/core/multiplayer'
import { normalizeAdministrativeHostingSource } from '../../src/domain/entitlement/administrative-hosting-source'
import { hashEntitlementAdminAction } from '../../src/domain/entitlement/entitlement-admin-action'

const at = '2026-11-30T12:00:00.000Z'
const request = '2027-02-01T00:00:00.000Z'
const paidEnd = '2027-05-01T00:00:00.000Z'
function fixture(
  recorded: unknown = { version: 1, singlePlayer: true, multiplayer: true },
  includeBenefits = true,
) {
  const row = {
    id: randomUUID(),
    userId: randomUUID(),
    productId: randomUUID(),
    sourceKind: 'payment',
    sourceId: randomUUID(),
    version: 1,
    status: 'active',
    expiresAt: new Date(paidEnd) as Date | null,
    revokedAt: null as Date | null,
    snapshot: {
      schemaVersion: 2,
      productId: '',
      name: 'Original immutable product',
      fulfillment: {
        accessType: 'course',
        courseRef: 'studio',
        ...(includeBenefits ? { studioHosting: recorded } : {}),
      },
      resolvedAt: '2026-11-01T00:00:00.000Z',
    },
  }
  row.snapshot.productId = row.productId
  function action(changes: object = {}) {
    const definition = {
      id: randomUUID(),
      recordVersion: 2,
      entitlementId: row.id,
      ownerId: row.userId,
      actorId: randomUUID(),
      productId: row.productId,
      sourceKind: row.sourceKind,
      sourceId: row.sourceId,
      previousVersion: 0,
      resultingVersion: 1,
      action: 'extend',
      effectiveAt: at,
      createdAt: at,
      requestedExpiresAt: request,
      previousStatus: 'active',
      previousExpiresAt: row.expiresAt?.toISOString() ?? null,
      previousRevokedAt: null,
      resultingStatus: row.status,
      resultingExpiresAt: row.expiresAt?.toISOString() ?? null,
      resultingRevokedAt: row.revokedAt?.toISOString() ?? null,
      snapshotHash: createHash('sha256').update(canonicalJson(row.snapshot)).digest('hex'),
      ...changes,
    }
    return { ...definition, payloadHash: hashEntitlementAdminAction(definition) }
  }
  return { row, action }
}

test('explicit manual permission uses original benefits and its real audit event/version, not the larger paid expiry', async () => {
  const f = fixture(),
    action = f.action(),
    result = await normalizeAdministrativeHostingSource(f.row, [action], at)
  expect(result.status).toBe('resolved')
  if (result.status !== 'resolved') throw new Error('Expected controlled authority')
  expect(result).toMatchObject({
    authority: { eventId: action.id, revision: 1, effectiveAt: at },
    source: { kind: 'manual', id: `entitlement-admin:${f.row.id}` },
    intervals: [
      {
        startsAt: at,
        endsAt: request,
        benefits: { singlePlayer: true, multiplayer: true },
      },
    ],
  })
  expect(result.evidenceHash).toMatch(/^[a-f0-9]{64}$/)
  expect(result.source.id).not.toBe(f.row.sourceId)
  expect('sourceVersion' in result).toBe(false)
})

test('active unlimited results do not turn a finite manual request into lifetime hosting', async () => {
  const f = fixture()
  f.row.expiresAt = null
  const result = await normalizeAdministrativeHostingSource(f.row, [f.action()], at)
  expect(result.status).toBe('resolved')
  if (result.status !== 'resolved') throw new Error('Expected explicit finite request')
  expect(result.intervals[0]?.endsAt).toBe(request)
})

test('explicit false produces an empty authoritative snapshot without changing its actual revision', async () => {
  const f = fixture({ version: 1, singlePlayer: false, multiplayer: false })
  const result = await normalizeAdministrativeHostingSource(f.row, [f.action()], at, {
    invalid: true,
  })
  expect(result.status).toBe('resolved')
  if (result.status !== 'resolved') throw new Error('Explicit false must remain resolved')
  expect(result.intervals).toEqual([])
  expect(result.authority.revision).toBe(1)
})

test('missing or invalid/future benefits never become permission inferred from a course or label', async () => {
  for (const recorded of [
    null,
    { version: 2, singlePlayer: true, multiplayer: true },
    'multiplayer',
  ]) {
    const f = fixture(recorded)
    expect(await normalizeAdministrativeHostingSource(f.row, [f.action()], at)).toEqual({
      status: 'unresolved',
      reason: 'benefits-unresolved',
    })
  }
  const legacy = fixture({}, false)
  expect(await normalizeAdministrativeHostingSource(legacy.row, [legacy.action()], at)).toEqual({
    status: 'unresolved',
    reason: 'benefits-unresolved',
  })
})

test('explicit benefits and future snapshot formats cannot be replaced by a more permissive legacy map', async () => {
  for (const futureSnapshot of [false, true]) {
    const f = fixture({ version: 1, singlePlayer: true, multiplayer: false })
    if (futureSnapshot) f.row.snapshot.schemaVersion = 3
    const map = {
      version: 1,
      revision: 1,
      decisionRef: 'controlled-decision',
      entries: [
        {
          productId: f.row.productId,
          contractHash: await legacyHostingSnapshotHash(f.row.snapshot),
          benefits: { version: 1, singlePlayer: true, multiplayer: true },
        },
      ],
    }
    const result = await normalizeAdministrativeHostingSource(f.row, [f.action()], at, map)
    if (futureSnapshot)
      expect(result).toEqual({ status: 'unresolved', reason: 'benefits-unresolved' })
    else {
      expect(result.status).toBe('resolved')
      if (result.status !== 'resolved') throw new Error('Expected explicit original benefits')
      expect(result.intervals[0]?.benefits.multiplayer).toBe(false)
    }
  }
})

test('changed map decisions change evidence without pretending the Admin made another decision', async () => {
  const f = fixture({}, false),
    action = f.action()
  const map = {
    version: 1,
    revision: 1,
    decisionRef: 'controlled-decision-v1',
    entries: [
      {
        productId: f.row.productId,
        contractHash: await legacyHostingSnapshotHash(f.row.snapshot),
        benefits: { version: 1, singlePlayer: true, multiplayer: false },
      },
    ],
  }
  const first = await normalizeAdministrativeHostingSource(f.row, [action], at, map)
  const second = await normalizeAdministrativeHostingSource(f.row, [action], at, {
    ...map,
    revision: 2,
    decisionRef: 'controlled-decision-v2',
    entries: [
      { ...map.entries[0], benefits: { version: 1, singlePlayer: true, multiplayer: true } },
    ],
  })
  expect(first.status).toBe('resolved')
  expect(second.status).toBe('resolved')
  if (first.status !== 'resolved' || second.status !== 'resolved')
    throw new Error('Controlled decision inputs did not resolve')
  expect(first.authority).toEqual(second.authority)
  expect(first.source).toEqual(second.source)
  expect(first.evidenceHash).not.toBe(second.evidenceHash)
  expect(first.intervals[0]?.benefits.multiplayer).toBe(false)
  expect(second.intervals[0]?.benefits.multiplayer).toBe(true)
  expect('sourceVersion' in first).toBe(false)
})

test('one revoked item does not overwrite the independent manual authority of another item from the same payment', async () => {
  const first = fixture(),
    second = fixture()
  second.row.userId = first.row.userId
  second.row.sourceId = first.row.sourceId
  first.row.status = 'revoked'
  first.row.revokedAt = new Date(at)
  const revoked = await normalizeAdministrativeHostingSource(
    first.row,
    [first.action({ action: 'revoke', requestedExpiresAt: null })],
    at,
  )
  const active = await normalizeAdministrativeHostingSource(second.row, [second.action()], at)
  expect(revoked.status).toBe('resolved')
  expect(active.status).toBe('resolved')
  if (revoked.status !== 'resolved' || active.status !== 'resolved')
    throw new Error('Controlled independent authorities did not resolve')
  expect(revoked.source.id).not.toBe(active.source.id)
  expect(revoked.intervals).toEqual([])
  expect(active.intervals).toHaveLength(1)
})

test('legacy mapping uses the exact wrapped snapshot hash, with immutable inputs across awaits', async () => {
  const f = fixture({}, false),
    action = f.action()
  const map = {
    version: 1,
    revision: 2,
    decisionRef: 'approved-fixture-decision',
    entries: [
      {
        productId: f.row.productId,
        contractHash: await legacyHostingSnapshotHash(f.row.snapshot),
        benefits: { version: 1, singlePlayer: true, multiplayer: false },
      },
    ],
  }
  const pending = normalizeAdministrativeHostingSource(f.row, [action], at, map)
  f.row.userId = randomUUID()
  f.row.snapshot.name = 'Changed later'
  map.entries[0]!.benefits.multiplayer = true
  const result = await pending
  expect(result.status).toBe('resolved')
  if (result.status !== 'resolved') throw new Error('Expected original approved decision')
  expect(result.intervals[0]?.benefits).toEqual({ singlePlayer: true, multiplayer: false })
  expect(result.timeline.actions[0]?.ownerId).toBe(action.ownerId)
})

test('a snapshot from another product, a current state conflict or unverified audit fails explicitly', async () => {
  const f = fixture(),
    action = f.action()
  f.row.snapshot.productId = randomUUID()
  expect(await normalizeAdministrativeHostingSource(f.row, [action], at)).toEqual({
    status: 'unresolved',
    reason: 'snapshot-binding-conflict',
  })
  f.row.snapshot.productId = f.row.productId
  f.row.version = 0
  expect(await normalizeAdministrativeHostingSource(f.row, [action], at)).toEqual({
    status: 'unresolved',
    reason: 'current-state-conflict',
  })
  f.row.version = 1
  f.row.expiresAt = new Date('2027-08-01T00:00:00Z')
  expect(await normalizeAdministrativeHostingSource(f.row, [action], at)).toEqual({
    status: 'unresolved',
    reason: 'current-state-conflict',
  })
  f.row.expiresAt = new Date(paidEnd)
  expect(
    await normalizeAdministrativeHostingSource(f.row, [{ ...action, actorId: randomUUID() }], at),
  ).toEqual({ status: 'unresolved', reason: 'authority-unresolved' })
  expect(
    await normalizeAdministrativeHostingSource(
      f.row,
      [f.action({ recordVersion: 1, requestedExpiresAt: null })],
      at,
    ),
  ).toEqual({ status: 'unresolved', reason: 'authority-unresolved' })
})

test('a later financial version does not invent more human authority or erase the recorded request', async () => {
  const f = fixture(),
    action = f.action()
  f.row.version = 5
  f.row.expiresAt = new Date('2028-01-01T00:00:00Z')
  const result = await normalizeAdministrativeHostingSource(f.row, [action], at)
  expect(result.status).toBe('resolved')
  if (result.status !== 'resolved') throw new Error('Expected independent admin evidence')
  expect(result.authority.revision).toBe(1)
  expect(result.intervals[0]?.endsAt).toBe(request)
})

test('no history creates no grant, and invalid or oversized stored snapshots are not accepted', async () => {
  const f = fixture()
  expect(await normalizeAdministrativeHostingSource(f.row, [], at)).toEqual({ status: 'none' })
  f.row.expiresAt = new Date('invalid')
  expect(await normalizeAdministrativeHostingSource(f.row, [], at)).toEqual({
    status: 'unresolved',
    reason: 'invalid-entitlement',
  })
  f.row.expiresAt = new Date(paidEnd)
  f.row.snapshot.name = 'x'.repeat(128 * 1024)
  expect(await normalizeAdministrativeHostingSource(f.row, [], at)).toEqual({
    status: 'unresolved',
    reason: 'invalid-entitlement',
  })
})
