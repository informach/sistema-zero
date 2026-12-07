import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  adultRemovalPeerReceiptHash,
  canonicalAdultRemovalPeerRecord,
} from '../src/account-removal/peer'
import {
  ADULT_REMOVAL_RETENTION_POLICIES,
  qualifyAdultRemovalPeerDestination,
} from '../src/account-removal/peer-destination'
import {
  canonicalDemoPrivateCleanup,
  DemoPrivateCleanupReceiptSchema,
  DemoPrivatePermitSchema,
  demoPrivateObjectKey,
} from '../src/activity-demo-private'
import { sha256Hex } from '../src/security'

test('server permit binds owner, demo, step, content and incarnation; no arbitrary storage address', () => {
  const value = {
    permitId: randomUUID(),
    accountId: randomUUID(),
    demoId: randomUUID(),
    stepId: randomUUID(),
    sha256: 'a'.repeat(64),
  }
  const permit = { ...value, storageKey: demoPrivateObjectKey(value) }
  expect(DemoPrivatePermitSchema.safeParse(permit).success).toBe(true)
  for (const field of ['permitId', 'accountId', 'demoId', 'stepId'] as const)
    expect(DemoPrivatePermitSchema.safeParse({ ...permit, [field]: randomUUID() }).success).toBe(
      false,
    )
  expect(
    DemoPrivatePermitSchema.safeParse({ ...permit, storageKey: 'materials/private.json' }).success,
  ).toBe(false)
})

test('V5 requires private same-op/owner proof; historical literal receipt preimages remain unchanged', () => {
  const operationId = randomUUID(),
    accountId = randomUUID(),
    at = new Date().toISOString()
  const historical = {
    namespace: 'members' as const,
    operationId,
    target: { kind: 'adult_account' as const, accountId },
    state: 'peer_purged' as const,
    purposeHash: 'b'.repeat(64),
    policy: 'members-adult-namespace-v4',
    receiptHash: 'c'.repeat(64),
    completedAt: at,
    deleted: {},
    retained: Object.fromEntries(
      Object.keys(ADULT_REMOVAL_RETENTION_POLICIES.members.dispositions).map((key) => [key, 0]),
    ),
  }
  expect(qualifyAdultRemovalPeerDestination(historical).state).toBe('qualified')
  expect(
    qualifyAdultRemovalPeerDestination({ ...historical, policy: 'members-adult-namespace-v5' })
      .state,
  ).toBe('review_required')
  const privateCleanup = DemoPrivateCleanupReceiptSchema.parse({
    purpose: 'activity_demo_private_retirement_v1',
    state: 'confirmed',
    operationId,
    accountId,
    manifestHash: 'd'.repeat(64),
    objectCount: 1,
    proofHash: 'e'.repeat(64),
    completedAt: at,
    receiptHash: '0'.repeat(64),
  })
  privateCleanup.receiptHash = sha256Hex(canonicalDemoPrivateCleanup(privateCleanup))
  const v5 = { ...historical, policy: 'members-adult-namespace-v5', privateCleanup }
  expect(qualifyAdultRemovalPeerDestination(v5).state).toBe('qualified')
  expect(
    qualifyAdultRemovalPeerDestination({
      ...v5,
      privateCleanup: { ...privateCleanup, accountId: randomUUID() },
    }).state,
  ).toBe('review_required')
  expect(adultRemovalPeerReceiptHash(v5) === adultRemovalPeerReceiptHash(historical)).toBe(false)
  // v6 (07/12/2026): as mesmas chaves e a mesma exigência da limpeza privada da operação.
  const v6 = { ...v5, policy: 'members-adult-namespace-v6' }
  expect(qualifyAdultRemovalPeerDestination(v6).state).toBe('qualified')
  expect(
    qualifyAdultRemovalPeerDestination({ ...historical, policy: 'members-adult-namespace-v6' })
      .state,
  ).toBe('review_required')
  const command = {
    purpose: 'adult_removal_peer_v2',
    namespace: historical.namespace,
    operationId,
    target: historical.target,
    expectedPurposeHash: historical.purposeHash,
  }
  const record = {
    command,
    requestHash: 'f'.repeat(64),
    policy: historical.policy,
    completedAt: at,
    deleted: {},
    retained: {},
  }
  expect(canonicalAdultRemovalPeerRecord(record)).toBe(
    JSON.stringify({ purpose: 'adult_removal_peer_receipt_v2', record }),
  )
})
