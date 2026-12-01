import { expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import {
  assertEntitlementAccessSnapshot,
  EMPTY_ENTITLEMENT_ACCESS_AUDIT_HASH,
  ENTITLEMENT_ACCESS_NORMALIZER,
  EntitlementAccessConflictError,
  type EntitlementAccessProposal,
  EntitlementAccessProposalSchema,
  prepareEntitlementAccessSnapshot,
} from '../../src/domain/entitlement/entitlement-access-state'

const at = '2026-11-01T00:00:00.000Z',
  later = '2026-11-02T00:00:00.000Z'
const digest = (value: unknown) => createHash('sha256').update(canonicalJson(value)).digest('hex')
function proposal(): EntitlementAccessProposal {
  const entitlementId = randomUUID(),
    source = { kind: 'payment' as const, id: randomUUID() }
  return {
    binding: {
      entitlementId,
      accountId: randomUUID(),
      productId: randomUUID(),
      source,
      snapshotHash: 'a'.repeat(64),
      contractHash: 'b'.repeat(64),
    },
    financial: {
      reference: {
        version: 1,
        source,
        eventId: randomUUID(),
        consumerId: 'funnel',
        sourceVersion: 1,
        snapshotHash: 'c'.repeat(64),
      },
      inputHash: 'd'.repeat(64),
    },
    licensed: { hash: 'e'.repeat(64), status: 'resolved', intervalCount: 1 },
    manual: null,
    dependencies: [
      { kind: 'payments', id: `${source.kind}:${source.id}`, version: 1, hash: 'd'.repeat(64) },
      { kind: 'admin', id: entitlementId, version: 0, hash: EMPTY_ENTITLEMENT_ACCESS_AUDIT_HASH },
      { kind: 'course-policy', id: entitlementId, version: 0, hash: 'f'.repeat(64) },
      { kind: 'normalizer', ...ENTITLEMENT_ACCESS_NORMALIZER },
    ],
  }
}
function update(
  input: EntitlementAccessProposal,
  kind: string,
  version: number | null,
  hash: string,
) {
  input.dependencies = input.dependencies.map((item) =>
    item.kind === kind ? { ...item, version, hash } : item,
  )
  return input
}
function first(input: unknown = proposal()) {
  return prepareEntitlementAccessSnapshot(input, null, randomUUID(), at).snapshot
}

test('projection captures a canonical, independent and immutable snapshot; replay preserves the original observation', () => {
  const input = proposal(),
    saved = first(input)
  input.binding.accountId = randomUUID()
  expect(saved.proposal.binding.accountId).not.toBe(input.binding.accountId)
  expect(Reflect.set(saved.proposal.licensed, 'status', 'review')).toBe(false)
  expect(assertEntitlementAccessSnapshot(saved)).toEqual(saved)
  const replay = EntitlementAccessProposalSchema.parse(saved.proposal)
  replay.dependencies.reverse()
  const result = prepareEntitlementAccessSnapshot(replay, saved, randomUUID(), later)
  expect(result.outcome).toBe('unchanged')
  expect(result.snapshot).toEqual(saved)
  expect(saved.revision).toBe(1)
})

test('a real new source version advances normalization independently of the source version number', () => {
  const saved = first(),
    next = EntitlementAccessProposalSchema.parse(saved.proposal)
  next.financial.reference.sourceVersion = 90
  next.financial.reference.eventId = randomUUID()
  next.financial.inputHash = '1'.repeat(64)
  update(next, 'payments', 90, next.financial.inputHash)
  const result = prepareEntitlementAccessSnapshot(next, saved, randomUUID(), later)
  expect(result.outcome).toBe('changed')
  expect(result.snapshot.revision).toBe(2)
  expect(result.snapshot.proposal.financial.reference.sourceVersion).toBe(90)
  expect(result.snapshot.recordedAt).toBe(later)
})

test('missing course policy closes licensed periods without erasing an independently audited manual extension', () => {
  const input = proposal()
  input.licensed.status = 'review'
  input.licensed.intervalCount = 0
  input.manual = { hash: '1'.repeat(64), status: 'resolved', intervalCount: 1 }
  update(input, 'admin', 2, '2'.repeat(64))
  update(input, 'course-policy', null, '3'.repeat(64))
  expect(first(input).proposal.manual?.status).toBe('resolved')
  input.licensed.status = 'resolved'
  input.licensed.intervalCount = 1
  expect(() => first(input)).toThrow(EntitlementAccessConflictError)
})

test('proven zero stays distinct from uncertainty when an original grace policy is missing', () => {
  const input = proposal()
  input.licensed.intervalCount = 0
  update(input, 'course-policy', null, '1'.repeat(64))
  expect(first(input).proposal.licensed).toMatchObject({ status: 'resolved', intervalCount: 0 })
  input.licensed.intervalCount = 1
  expect(() => first(input)).toThrow(EntitlementAccessConflictError)
})

test('review pointers cannot claim positive intervals and pointer capacity is bounded', () => {
  for (const intervalCount of [-1, 1.5, 4097]) {
    const input = proposal()
    input.licensed.intervalCount = intervalCount
    expect(() => first(input)).toThrow(EntitlementAccessConflictError)
  }
  const input = proposal()
  input.licensed.status = 'review'
  expect(() => first(input)).toThrow(EntitlementAccessConflictError)
})

test('unknown dependencies retain the previous watermark and cannot restore an older or changed authority', () => {
  const input = proposal()
  input.manual = { hash: '1'.repeat(64), status: 'resolved', intervalCount: 1 }
  update(input, 'admin', 4, '2'.repeat(64))
  const saved = first(input),
    unknown = structuredClone(input)
  unknown.licensed.status = 'review'
  unknown.licensed.intervalCount = 0
  unknown.manual = { hash: '3'.repeat(64), status: 'review', intervalCount: 0 }
  update(unknown, 'admin', null, '4'.repeat(64))
  const uncertain = prepareEntitlementAccessSnapshot(unknown, saved, randomUUID(), later).snapshot
  expect(uncertain.watermarks.find((item) => item.kind === 'admin')).toMatchObject({
    version: 4,
    hash: '2'.repeat(64),
  })
  for (const [version, hash] of [
    [3, '2'.repeat(64)],
    [4, '5'.repeat(64)],
  ] as const) {
    const regressed = structuredClone(input)
    update(regressed, 'admin', version, hash)
    expect(() =>
      prepareEntitlementAccessSnapshot(regressed, uncertain, randomUUID(), later),
    ).toThrow(EntitlementAccessConflictError)
  }
  expect(prepareEntitlementAccessSnapshot(input, uncertain, randomUUID(), later).outcome).toBe(
    'changed',
  )
})

test('unknown or empty Admin authority cannot manufacture either positive branch', () => {
  for (const mode of [
    'missing-admin',
    'manual-with-empty-admin',
    'empty-admin-wrong-hash',
  ] as const) {
    const input = proposal()
    if (mode === 'missing-admin') update(input, 'admin', null, '1'.repeat(64))
    if (mode === 'manual-with-empty-admin')
      input.manual = { hash: '1'.repeat(64), status: 'resolved', intervalCount: 1 }
    if (mode === 'empty-admin-wrong-hash') update(input, 'admin', 0, '1'.repeat(64))
    expect(() => first(input)).toThrow(EntitlementAccessConflictError)
  }
  const review = proposal()
  update(review, 'admin', null, '1'.repeat(64))
  review.licensed.status = 'review'
  review.licensed.intervalCount = 0
  review.manual = { hash: '2'.repeat(64), status: 'review', intervalCount: 0 }
  expect(first(review).proposal.licensed.status).toBe('review')
})

test('identities, original hashes, merchant and content at the same financial version cannot drift', () => {
  const saved = first()
  const mutations: ((input: EntitlementAccessProposal) => void)[] = [
    (v) => {
      v.binding.accountId = randomUUID()
    },
    (v) => {
      v.binding.productId = randomUUID()
    },
    (v) => {
      v.binding.entitlementId = randomUUID()
    },
    (v) => {
      v.binding.snapshotHash = '1'.repeat(64)
    },
    (v) => {
      v.binding.contractHash = '1'.repeat(64)
    },
    (v) => {
      v.financial.reference.consumerId = 'other-owner'
    },
    (v) => {
      v.financial.reference.eventId = randomUUID()
    },
    (v) => {
      v.financial.reference.snapshotHash = '1'.repeat(64)
    },
    (v) => {
      v.financial.inputHash = '1'.repeat(64)
      update(v, 'payments', 1, v.financial.inputHash)
    },
    (v) => {
      v.licensed.hash = '1'.repeat(64)
    },
  ]
  for (const mutate of mutations) {
    const input = EntitlementAccessProposalSchema.parse(saved.proposal)
    mutate(input)
    expect(() => prepareEntitlementAccessSnapshot(input, saved, randomUUID(), later)).toThrow(
      EntitlementAccessConflictError,
    )
  }
})

test('strict proof rejects duplicate or foreign dependencies, unknown authority fields and future codecs', () => {
  const good = proposal()
  for (const input of [
    { ...good, bypass: true },
    { ...good, binding: { ...good.binding, active: true } },
    {
      ...good,
      financial: { ...good.financial, reference: { ...good.financial.reference, version: 2 } },
    },
    { ...good, dependencies: [...good.dependencies.slice(0, 3), good.dependencies[0]] },
    update(structuredClone(good), 'normalizer', 2, ENTITLEMENT_ACCESS_NORMALIZER.hash),
    {
      ...good,
      dependencies: good.dependencies.map((v) =>
        v.kind === 'admin' ? { ...v, id: randomUUID() } : v,
      ),
    },
  ])
    expect(() => first(input)).toThrow(EntitlementAccessConflictError)
})

test('all saved metadata, proof hashes, dependency order and watermarks are integrity checked', () => {
  const saved = first()
  for (const change of [
    { revision: 2 },
    { eventId: randomUUID() },
    { recordedAt: later },
    { bindingHash: '1'.repeat(64) },
    { dependencyHash: '1'.repeat(64) },
    { contentHash: '1'.repeat(64) },
    { snapshotHash: '1'.repeat(64) },
    { watermarks: [...saved.watermarks].reverse() },
    { proposal: { ...saved.proposal, dependencies: [...saved.proposal.dependencies].reverse() } },
  ])
    expect(() => assertEntitlementAccessSnapshot({ ...saved, ...change })).toThrow(
      EntitlementAccessConflictError,
    )
  const malformed = structuredClone(saved)
  const unknown = {
    ...malformed,
    proposal: {
      ...malformed.proposal,
      licensed: { ...malformed.proposal.licensed, status: 'review', intervalCount: 0 },
      manual: { hash: '1'.repeat(64), status: 'review', intervalCount: 0 },
      dependencies: malformed.proposal.dependencies.map((v) =>
        v.kind === 'admin' ? { ...v, version: null } : v,
      ),
    },
    watermarks: malformed.watermarks.map((v) =>
      v.kind === 'admin' ? { ...v, version: 5, hash: null } : v,
    ),
  }
  const { snapshotHash: _discard, ...body } = unknown
  expect(() =>
    assertEntitlementAccessSnapshot({
      ...body,
      snapshotHash: digest(['members.entitlement-access-snapshot', 1, body]),
    }),
  ).toThrow(EntitlementAccessConflictError)
})

test('invalid event and time are rejected even on a replay; changes cannot reuse an event or overflow revision', () => {
  const saved = first()
  for (const [event, time] of [
    ['bad', later],
    [randomUUID(), 'bad'],
    [randomUUID(), '2026-02-30T00:00:00Z'],
    [randomUUID(), '2026-10-01T00:00:00Z'],
  ])
    expect(() => prepareEntitlementAccessSnapshot(saved.proposal, saved, event!, time!)).toThrow(
      EntitlementAccessConflictError,
    )
  const next = EntitlementAccessProposalSchema.parse(saved.proposal)
  update(next, 'course-policy', 1, '1'.repeat(64))
  expect(() => prepareEntitlementAccessSnapshot(next, saved, saved.eventId, later)).toThrow(
    EntitlementAccessConflictError,
  )
  const { snapshotHash: _discard, ...body } = { ...saved, revision: Number.MAX_SAFE_INTEGER }
  const full = assertEntitlementAccessSnapshot({
    ...body,
    snapshotHash: digest(['members.entitlement-access-snapshot', 1, body]),
  })
  expect(() => prepareEntitlementAccessSnapshot(next, full, randomUUID(), later)).toThrow(
    EntitlementAccessConflictError,
  )
})
