import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  assertEntitlementAccessReconciliation,
  captureEntitlementAccessReconciliation,
  inspectEntitlementAccessReconciliation,
} from '../../src/domain/entitlement/entitlement-access-reconciliation'
import {
  EMPTY_ENTITLEMENT_ACCESS_AUDIT_HASH,
  ENTITLEMENT_ACCESS_NORMALIZER,
  EntitlementAccessConflictError,
  type EntitlementAccessProposal,
  prepareEntitlementAccessSnapshot,
} from '../../src/domain/entitlement/entitlement-access-state'
import { MURAL_GIFT_ACCESS } from '../../src/domain/entitlement/mural-visitor'

const at = '2026-12-01T12:00:00.000Z',
  end = '2026-12-02T12:00:00.000Z',
  later = '2026-12-03T12:00:00.000Z'
function fixture(derived = false) {
  const row = {
      id: randomUUID(),
      userId: randomUUID(),
      productId: derived ? MURAL_GIFT_ACCESS.kids.visitorProductId : randomUUID(),
      sourceKind: 'payment' as const,
      sourceId: randomUUID(),
      version: 3,
      status: 'active' as 'active' | 'expired' | 'revoked' | 'pending',
      expiresAt: new Date(end) as Date | null,
      revokedAt: null as Date | null,
      originalSnapshotHash: 'a'.repeat(64),
    },
    financialSource = derived
      ? { kind: 'subscription' as const, id: randomUUID() }
      : { kind: row.sourceKind, id: row.sourceId }
  const proposal: EntitlementAccessProposal = {
      binding: {
        entitlementId: row.id,
        accountId: row.userId,
        productId: row.productId,
        source: { kind: row.sourceKind, id: row.sourceId },
        snapshotHash: row.originalSnapshotHash,
        contractHash: 'b'.repeat(64),
        ...(derived
          ? {
              derivation: {
                version: 1 as const,
                kind: 'mural-visitor' as const,
                audience: 'kids' as const,
                parentSource: financialSource,
                anchorEntitlementId: randomUUID(),
                anchorSnapshotHash: 'c'.repeat(64),
              },
            }
          : {}),
      },
      financial: {
        reference: {
          version: 1,
          source: financialSource,
          eventId: randomUUID(),
          consumerId: 'controlled',
          sourceVersion: 1,
          snapshotHash: 'd'.repeat(64),
        },
        inputHash: 'e'.repeat(64),
      },
      licensed: { status: 'resolved', intervalCount: 0, hash: 'f'.repeat(64) },
      manual: null,
      dependencies: [
        { kind: 'admin', id: row.id, version: 0, hash: EMPTY_ENTITLEMENT_ACCESS_AUDIT_HASH },
        { kind: 'course-policy', id: row.id, version: 0, hash: '1'.repeat(64) },
        { kind: 'normalizer', ...ENTITLEMENT_ACCESS_NORMALIZER },
        {
          kind: 'payments',
          id: `${financialSource.kind}:${financialSource.id}`,
          version: 1,
          hash: 'e'.repeat(64),
        },
      ],
    },
    head = prepareEntitlementAccessSnapshot(proposal, null, randomUUID(), at).snapshot,
    receipt = captureEntitlementAccessReconciliation(row, head, at)
  return { row, proposal, head, receipt }
}

test('the physical reconciliation is isolated, immutable and tied to the exact business head', () => {
  const f = fixture()
  expect(assertEntitlementAccessReconciliation(f.receipt)).toEqual(f.receipt)
  expect(f.receipt.state.access).toEqual({ revision: 1, snapshotHash: f.head.snapshotHash })
  expect(f.receipt.state.entitlementVersion).toBe(3)
  expect(Reflect.set(f.receipt.state.source, 'id', randomUUID())).toBe(false)
  expect(Reflect.set(f.receipt.state.access, 'revision', 2)).toBe(false)
  expect(Reflect.set(f.receipt.state, 'status', 'revoked')).toBe(false)
  expect(Reflect.set(f.receipt, 'stateHash', '0'.repeat(64))).toBe(false)
  f.row.expiresAt?.setTime(0)
  expect(f.receipt.state.expiresAt).toBe(end)
})

test('clock-only replay preserves the state hash and never allocates a new business revision', () => {
  const f = fixture(),
    replay = captureEntitlementAccessReconciliation(f.row, f.head, later)
  expect(replay.stateHash).toBe(f.receipt.stateHash)
  expect(replay.state).toEqual(f.receipt.state)
  expect(replay.recordedAt).toBe(later)
  expect(f.head.revision).toBe(1)
  expect(inspectEntitlementAccessReconciliation(replay, f.row, f.head, later)).toMatchObject({
    status: 'matched',
    via: 'exact',
  })
})

test.each([
  'version',
  'status',
  'expiresAt',
  'revokedAt',
] as const)('a real physical %s change needs a new receipt even if permission content did not change', (field) => {
  const f = fixture(),
    row = structuredClone(f.row)
  if (field === 'version') row.version++
  else if (field === 'status') row.status = 'pending'
  else row[field] = new Date(later)
  const next = captureEntitlementAccessReconciliation(row, f.head, later)
  expect(next.stateHash).not.toBe(f.receipt.stateHash)
  expect(next.state.access).toEqual(f.receipt.state.access)
  expect(inspectEntitlementAccessReconciliation(f.receipt, row, f.head, later).status).toBe(
    'unmatched',
  )
  expect(inspectEntitlementAccessReconciliation(next, row, f.head, later)).toMatchObject({
    status: 'matched',
    via: 'exact',
  })
  expect(f.head.revision).toBe(1)
})

test('a new actual business head invalidates the old physical receipt without adopting a new physical deadline', () => {
  const f = fixture(),
    proposal = structuredClone(f.proposal)
  proposal.financial.reference.sourceVersion++
  proposal.financial.reference.eventId = randomUUID()
  proposal.financial.inputHash = '2'.repeat(64)
  proposal.dependencies = proposal.dependencies.map((dep) =>
    dep.kind === 'payments' ? { ...dep, version: 2, hash: proposal.financial.inputHash } : dep,
  )
  const head = prepareEntitlementAccessSnapshot(proposal, f.head, randomUUID(), end).snapshot,
    next = captureEntitlementAccessReconciliation(f.row, head, end)
  expect(head.revision).toBe(2)
  expect(next.stateHash).not.toBe(f.receipt.stateHash)
  expect(next.state.expiresAt).toBe(end)
  expect(inspectEntitlementAccessReconciliation(f.receipt, f.row, head, later).status).toBe(
    'unmatched',
  )
  expect(inspectEntitlementAccessReconciliation(next, f.row, head, later).status).toBe('matched')
})

test('only the exact elapsed active-to-expired CAS may follow an earlier receipt without another normalization', () => {
  const f = fixture(),
    expired = { ...f.row, version: f.row.version + 1, status: 'expired' }
  expect(inspectEntitlementAccessReconciliation(f.receipt, expired, f.head, at).status).toBe(
    'unmatched',
  )
  expect(inspectEntitlementAccessReconciliation(f.receipt, expired, f.head, end)).toMatchObject({
    status: 'matched',
    via: 'natural-expiration',
  })
  expect(inspectEntitlementAccessReconciliation(f.receipt, expired, f.head, later)).toMatchObject({
    status: 'matched',
    via: 'natural-expiration',
  })
  expect(f.receipt.state.status).toBe('active')
  expect(f.receipt.state.access.revision).toBe(1)
})

test('natural expiration cannot hide a changed deadline, revocation, owner, source, policy snapshot or skipped CAS', () => {
  const f = fixture(),
    expired = { ...f.row, version: f.row.version + 1, status: 'expired' }
  for (const row of [
    { ...expired, expiresAt: new Date(at) },
    { ...expired, expiresAt: new Date(later) },
    { ...expired, expiresAt: null },
    { ...expired, revokedAt: new Date(end) },
    { ...expired, version: f.row.version + 2 },
    { ...expired, status: 'revoked' },
    { ...expired, userId: randomUUID() },
    { ...expired, sourceId: randomUUID() },
    { ...expired, originalSnapshotHash: '3'.repeat(64) },
  ])
    expect(inspectEntitlementAccessReconciliation(f.receipt, row, f.head, later).status).toBe(
      'unmatched',
    )
})

test('an unlimited or already revoked receipt cannot masquerade as a natural expiration', () => {
  for (const status of ['active', 'revoked', 'expired', 'pending'] as const) {
    const f = fixture(),
      row = { ...f.row, status, expiresAt: null },
      receipt = captureEntitlementAccessReconciliation(row, f.head, at)
    expect(
      inspectEntitlementAccessReconciliation(
        receipt,
        { ...row, version: row.version + 1, status: 'expired' },
        f.head,
        later,
      ).status,
    ).toBe('unmatched')
  }
})

test('a derived visitor binds the physical payment independently from the parent financial subscription', () => {
  const f = fixture(true)
  expect(f.receipt.state.source).toEqual({ kind: 'payment', id: f.row.sourceId })
  expect(f.receipt.state.source).not.toEqual(f.head.proposal.financial.reference.source)
  expect(inspectEntitlementAccessReconciliation(f.receipt, f.row, f.head, at).status).toBe(
    'matched',
  )
  expect(() =>
    captureEntitlementAccessReconciliation(
      {
        ...f.row,
        sourceKind: 'subscription',
        sourceId: f.head.proposal.financial.reference.source.id,
      },
      f.head,
      at,
    ),
  ).toThrow(EntitlementAccessConflictError)
})

test('scope and original snapshot mismatches cannot produce a reconciliation receipt', () => {
  const f = fixture()
  for (const field of ['id', 'userId', 'productId', 'sourceId', 'originalSnapshotHash'] as const) {
    const row = {
      ...f.row,
      [field]: field === 'originalSnapshotHash' ? '4'.repeat(64) : randomUUID(),
    }
    expect(() => captureEntitlementAccessReconciliation(row, f.head, at)).toThrow(
      EntitlementAccessConflictError,
    )
  }
})

test('malformed, oversized, fractional or future wire state and corrupted hashes are refused', () => {
  const f = fixture()
  for (const record of [
    null,
    {},
    { ...f.receipt, stateHash: '0'.repeat(64) },
    { ...f.receipt, extra: true },
    { ...f.receipt, recordedAt: '10000-01-01T00:00:00.000Z' },
    { ...f.receipt, state: { ...f.receipt.state, version: 2 } },
    { ...f.receipt, state: { ...f.receipt.state, entitlementVersion: 1.5 } },
    { ...f.receipt, state: { ...f.receipt.state, entitlementVersion: 2147483648 } },
    {
      ...f.receipt,
      state: {
        ...f.receipt.state,
        access: { ...f.receipt.state.access, revision: Number.MAX_SAFE_INTEGER + 1 },
      },
    },
  ])
    expect(inspectEntitlementAccessReconciliation(record, f.row, f.head, later).status).toBe(
      'unmatched',
    )
  expect(inspectEntitlementAccessReconciliation(f.receipt, f.row, f.head, 'invalid').status).toBe(
    'unmatched',
  )
  expect(
    inspectEntitlementAccessReconciliation(
      captureEntitlementAccessReconciliation(f.row, f.head, later),
      f.row,
      f.head,
      end,
    ).status,
  ).toBe('unmatched')
  expect(() =>
    captureEntitlementAccessReconciliation(f.row, f.head, '2026-12-01T11:59:59.999Z'),
  ).toThrow(EntitlementAccessConflictError)
  expect(() =>
    captureEntitlementAccessReconciliation({ ...f.row, expiresAt: new Date(NaN) }, f.head, at),
  ).toThrow(EntitlementAccessConflictError)
})

test('matching a receipt proves physical reconciliation even when licensed authority is explicitly in review', () => {
  const f = fixture(),
    proposal = structuredClone(f.proposal)
  proposal.licensed = { hash: '5'.repeat(64), status: 'review', intervalCount: 0 }
  const head = prepareEntitlementAccessSnapshot(proposal, null, randomUUID(), at).snapshot,
    receipt = captureEntitlementAccessReconciliation(f.row, head, at)
  expect(head.proposal.licensed.status).toBe('review')
  expect(inspectEntitlementAccessReconciliation(receipt, f.row, head, at)).toMatchObject({
    status: 'matched',
    via: 'exact',
  })
  expect('allowed' in receipt).toBe(false)
})
