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
  EntitlementAccessSnapshotSchema,
  prepareEntitlementAccessSnapshot,
} from '../../src/domain/entitlement/entitlement-access-state'
import { MURAL_GIFT_ACCESS, type MuralAudience } from '../../src/domain/entitlement/mural-visitor'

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
    update(
      structuredClone(good),
      'normalizer',
      ENTITLEMENT_ACCESS_NORMALIZER.version + 1,
      ENTITLEMENT_ACCESS_NORMALIZER.hash,
    ),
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

function derivedProposal(
  kind: 'payment' | 'subscription' = 'subscription',
  audience: MuralAudience = 'kids',
) {
  const input = proposal(),
    parent = { kind, id: kind === 'payment' ? input.binding.source.id : randomUUID() }
  input.binding.productId = MURAL_GIFT_ACCESS[audience].visitorProductId
  input.binding.derivation = {
    version: 1,
    kind: 'mural-visitor',
    audience,
    parentSource: parent,
    anchorEntitlementId: randomUUID(),
    anchorSnapshotHash: '1'.repeat(64),
  }
  input.financial.reference.source = parent
  input.dependencies = input.dependencies.map((dep) =>
    dep.kind === 'payments' ? { ...dep, id: `${kind}:${parent.id}` } : dep,
  )
  return input
}

test('the explicit visitor binding preserves its physical receipt and the actual financial parent', () => {
  const recurring = derivedProposal(),
    snapshot = first(recurring)
  expect(snapshot.proposal.binding.source.kind).toBe('payment')
  expect(snapshot.proposal.financial.reference.source.kind).toBe('subscription')
  expect(snapshot.proposal.binding.derivation?.parentSource).toEqual(
    recurring.financial.reference.source,
  )
  for (const audience of ['kids', 'adult'] as const)
    expect(first(derivedProposal('payment', audience)).proposal.binding.derivation?.audience).toBe(
      audience,
    )
})

test('an arbitrary source change, invented product, cyclic anchor, adult subscription and unknown derivation cannot pass', () => {
  const good = derivedProposal()
  const mutations: ((input: EntitlementAccessProposal) => void)[] = [
    (input) => {
      delete input.binding.derivation
    },
    (input) => {
      input.binding.productId = randomUUID()
    },
    (input) => {
      input.binding.source.kind = 'subscription'
    },
    (input) => {
      input.binding.derivation!.parentSource.id = randomUUID()
    },
    (input) => {
      input.binding.derivation!.anchorEntitlementId = input.binding.entitlementId
    },
    (input) => {
      input.binding.derivation!.audience = 'adult'
      input.binding.productId = MURAL_GIFT_ACCESS.adult.visitorProductId
    },
  ]
  for (const mutate of mutations) {
    const input = structuredClone(good)
    mutate(input)
    expect(() => first(input)).toThrow(EntitlementAccessConflictError)
  }
  expect(() =>
    first({
      ...good,
      binding: { ...good.binding, derivation: { ...good.binding.derivation, bypass: true } },
    }),
  ).toThrow(EntitlementAccessConflictError)
})

test('the parent, anchor and audience are immutable original binding data', () => {
  const input = derivedProposal('payment'),
    saved = first(input)
  for (const key of ['anchorEntitlementId', 'anchorSnapshotHash'] as const) {
    const next = structuredClone(input)
    next.binding.derivation![key] = key === 'anchorEntitlementId' ? randomUUID() : '2'.repeat(64)
    expect(() => prepareEntitlementAccessSnapshot(next, saved, randomUUID(), later)).toThrow(
      EntitlementAccessConflictError,
    )
  }
  const otherAudience = structuredClone(input)
  otherAudience.binding.productId = MURAL_GIFT_ACCESS.adult.visitorProductId
  otherAudience.binding.derivation!.audience = 'adult'
  expect(() => prepareEntitlementAccessSnapshot(otherAudience, saved, randomUUID(), later)).toThrow(
    EntitlementAccessConflictError,
  )
})

test('an intact V1 history remains readable and upgrades without rewriting original hashes; V1 cannot produce a new write', () => {
  const input = proposal(),
    raw = EntitlementAccessSnapshotSchema.parse(first(input))
  const oldHash = digest([
    'members.entitlement-access-normalizer',
    1,
    'separate-cash-license-manual',
    'original-grace-before-cuts',
    'disjoint-indexed-periods',
    'current-financial-and-admin-heads',
    'known-zero-without-course-policy',
  ])
  update(raw.proposal, 'normalizer', 1, oldHash)
  raw.dependencyHash = digest(raw.proposal.dependencies)
  raw.contentHash = digest(raw.proposal)
  raw.watermarks = raw.watermarks.map((dep) =>
    dep.kind === 'normalizer' ? { ...dep, version: 1, hash: oldHash } : dep,
  )
  const { snapshotHash: _discard, ...body } = raw
  const legacy = assertEntitlementAccessSnapshot({
    ...body,
    snapshotHash: digest(['members.entitlement-access-snapshot', 1, body]),
  })
  expect(legacy.bindingHash).toBe(raw.bindingHash)
  expect(legacy.proposal.binding).toEqual(input.binding)
  expect(() => first(legacy.proposal)).toThrow(EntitlementAccessConflictError)
  const next = prepareEntitlementAccessSnapshot(input, legacy, randomUUID(), later)
  expect(next.snapshot.revision).toBe(2)
  expect(next.snapshot.bindingHash).toBe(legacy.bindingHash)
  expect(next.snapshot.proposal.financial).toEqual(legacy.proposal.financial)
  expect(legacy.snapshotHash).toBe(digest(['members.entitlement-access-snapshot', 1, body]))
})
