import { expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import {
  hashEntitlementAdminAction,
  readEntitlementAdminAction,
} from '../../src/domain/entitlement/entitlement-admin-action'

function definition() {
  return {
    id: randomUUID(),
    recordVersion: 2 as const,
    entitlementId: randomUUID(),
    ownerId: randomUUID(),
    actorId: randomUUID(),
    productId: randomUUID(),
    sourceKind: 'payment' as const,
    sourceId: randomUUID(),
    previousVersion: 3,
    resultingVersion: 4,
    action: 'extend' as const,
    effectiveAt: new Date('2026-11-30T12:00:00.000Z'),
    requestedExpiresAt: new Date('2027-06-01T00:00:00.000Z'),
    previousStatus: 'active',
    previousExpiresAt: new Date('2027-05-01T00:00:00.000Z'),
    previousRevokedAt: null,
    resultingStatus: 'active',
    resultingExpiresAt: new Date('2027-06-01T00:00:00.000Z'),
    resultingRevokedAt: null,
    snapshotHash: 'a'.repeat(64),
    createdAt: new Date('2026-11-30T12:00:00.000Z'),
  }
}
function scope(
  value: Pick<
    ReturnType<typeof definition>,
    'entitlementId' | 'ownerId' | 'productId' | 'sourceKind' | 'sourceId' | 'snapshotHash'
  >,
) {
  const { entitlementId, ownerId, productId, sourceKind, sourceId, snapshotHash } = value
  return { entitlementId, ownerId, productId, sourceKind, sourceId, snapshotHash }
}
function wire(value: ReturnType<typeof definition>) {
  return { ...value, payloadHash: hashEntitlementAdminAction(value) }
}
function legacy(value: ReturnType<typeof definition>) {
  const { recordVersion: _version, requestedExpiresAt: _request, ...original } = value
  const normalized = Object.fromEntries(
    Object.entries(original).map(([key, field]) => [
      key,
      field instanceof Date ? field.toISOString() : field,
    ]),
  )
  // Independent implementation of the actual V1 producer's original envelope.
  const payloadHash = createHash('sha256')
    .update(canonicalJson({ version: 1, ...normalized }))
    .digest('hex')
  return { ...original, recordVersion: 1, requestedExpiresAt: null, payloadHash }
}

test('V2 evidence is canonical, owner-bound and immutable without changing input dates', () => {
  const input = definition(),
    before = input.effectiveAt.getTime()
  const result = readEntitlementAdminAction(wire(input), scope(input))
  expect(result.status).toBe('verified')
  if (result.status !== 'verified') throw new Error('Expected verified fixture')
  expect(result.intentKnown).toBe(true)
  expect(result.record.requestedExpiresAt).toBe('2027-06-01T00:00:00.000Z')
  expect(Object.isFrozen(result.record)).toBe(true)
  expect(input.effectiveAt.getTime()).toBe(before)
  const priorProducerBody = Object.fromEntries(
    Object.entries(input).map(([key, field]) => [
      key,
      field instanceof Date ? field.toISOString() : field,
    ]),
  )
  expect(hashEntitlementAdminAction(input)).toBe(
    createHash('sha256').update(canonicalJson(priorProducerBody)).digest('hex'),
  )
})

test('V1 verifies its original hash but never invents a missing extension deadline', () => {
  const input = definition(),
    old = legacy(input)
  const { payloadHash, ...fields } = old
  expect(hashEntitlementAdminAction(fields)).toBe(payloadHash)
  const result = readEntitlementAdminAction(old, scope(input))
  expect(result.status).toBe('verified')
  if (result.status !== 'verified') throw new Error('Expected verified fixture')
  expect(result.intentKnown).toBe(false)
  expect(result.record.requestedExpiresAt).toBeNull()
})

test('V1 explicit revocation remains known human intent without querying the actor current role', () => {
  const input = definition(),
    old = legacy(input)
  const fields = {
    ...old,
    action: 'revoke',
    resultingStatus: 'revoked',
    resultingRevokedAt: input.effectiveAt,
  }
  const { payloadHash: _hash, ...body } = fields
  const result = readEntitlementAdminAction(
    { ...body, payloadHash: hashEntitlementAdminAction(body) },
    scope(input),
  )
  expect(result.status).toBe('verified')
  if (result.status !== 'verified') throw new Error('Expected verified fixture')
  expect(result.intentKnown).toBe(true)
})

test('coherently rehashed evidence cannot change the expected owner, source, product or frozen snapshot', () => {
  const input = definition(),
    expected = scope(input)
  for (const change of [
    { ownerId: randomUUID() },
    { entitlementId: randomUUID() },
    { productId: randomUUID() },
    { sourceId: randomUUID() },
    { sourceKind: 'manual' },
    { snapshotHash: 'b'.repeat(64) },
  ]) {
    const body = { ...input, ...change }
    expect(
      readEntitlementAdminAction(
        { ...body, payloadHash: hashEntitlementAdminAction(body) },
        expected,
      ),
    ).toEqual({ status: 'unresolved', reason: 'binding-conflict' })
  }
})

test('altered dates or actor invalidate the saved evidence hash', () => {
  const input = definition(),
    evidence = wire(input)
  for (const change of [
    { actorId: randomUUID() },
    { resultingExpiresAt: new Date('2030-01-01T00:00:00.000Z') },
  ])
    expect(readEntitlementAdminAction({ ...evidence, ...change }, scope(input))).toEqual({
      status: 'unresolved',
      reason: 'hash-mismatch',
    })
})

test('future formats, unknown fields and unknown source versions never fall through to legacy', () => {
  const input = definition(),
    evidence = wire(input)
  expect(readEntitlementAdminAction({ ...evidence, recordVersion: 3 }, scope(input))).toEqual({
    status: 'unresolved',
    reason: 'unsupported-version',
  })
  expect(readEntitlementAdminAction({ ...evidence, freeMetadata: {} }, scope(input)).status).toBe(
    'unresolved',
  )
  expect(
    readEntitlementAdminAction({ ...evidence, sourceKind: 'future-source' }, scope(input)).status,
  ).toBe('unresolved')
})

test('missing V2 intent, reversed CAS and invalid dates fail closed', () => {
  const input = definition(),
    evidence = wire(input)
  for (const change of [
    { requestedExpiresAt: null },
    { requestedExpiresAt: input.effectiveAt },
    { resultingVersion: 5 },
    { effectiveAt: new Date(NaN) },
    { resultingExpiresAt: 'not-a-date' },
    { resultingStatus: 'revoked' },
    { previousVersion: -1 },
  ])
    expect(readEntitlementAdminAction({ ...evidence, ...change }, scope(input))).toEqual({
      status: 'unresolved',
      reason: 'invalid-record',
    })
})

test('unlimited result and equivalent time zones preserve the explicit finite request', () => {
  const input = { ...definition(), resultingExpiresAt: null }
  const originalHash = hashEntitlementAdminAction(input)
  const zoned = { ...input, effectiveAt: '2026-11-30T09:00:00-03:00' }
  expect(hashEntitlementAdminAction(zoned)).toBe(originalHash)
  const result = readEntitlementAdminAction({ ...zoned, payloadHash: originalHash }, scope(input))
  expect(result.status).toBe('verified')
  if (result.status !== 'verified') throw new Error('Expected verified fixture')
  expect(result.record.resultingExpiresAt).toBeNull()
  expect(result.record.requestedExpiresAt).toBe('2027-06-01T00:00:00.000Z')
})
