import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type {
  AdultRemovalPeerNamespace,
  AdultRemovalPeerReceipt,
} from '../src/account-removal/peer-contract'
import {
  ADULT_REMOVAL_RETENTION_POLICIES,
  qualifyAdultRemovalPeerDestination,
} from '../src/account-removal/peer-destination'

function receipt(namespace: AdultRemovalPeerNamespace): AdultRemovalPeerReceipt {
  const policy = ADULT_REMOVAL_RETENTION_POLICIES[namespace]
  return {
    namespace,
    operationId: randomUUID(),
    target: { kind: 'adult_account', accountId: randomUUID() },
    state: 'peer_purged',
    purposeHash: 'a'.repeat(64),
    receiptHash: 'b'.repeat(64),
    policy: policy.policy,
    completedAt: new Date().toISOString(),
    deleted: {},
    retained: Object.fromEntries(Object.keys(policy.dispositions).map((key) => [key, 0])),
  }
}

test('destinação qualificada preserva prova mínima do namespace sem bloquear por qualquer retained positivo', () => {
  const member = receipt('members')
  expect(
    qualifyAdultRemovalPeerDestination({
      ...member,
      retained: { ...member.retained, adult_namespace_bindings: 3 },
    }),
  ).toEqual({ state: 'qualified' })
  expect(qualifyAdultRemovalPeerDestination(receipt('hub'))).toEqual({ state: 'qualified' })
})

test('política desconhecida, inventário incompleto ou categoria nova não comprovam destinação', () => {
  const member = receipt('members')
  expect(
    qualifyAdultRemovalPeerDestination({ ...member, policy: 'members-adult-namespace-v1' }),
  ).toEqual({ state: 'review_required', reason: 'unknown_policy' })
  expect(qualifyAdultRemovalPeerDestination({ ...member, retained: {} })).toEqual({
    state: 'review_required',
    reason: 'incomplete_inventory',
  })
  expect(
    qualifyAdultRemovalPeerDestination({ ...member, retained: { ...member.retained, unknown: 0 } }),
  ).toEqual({ state: 'review_required', reason: 'incomplete_inventory' })
})

test('resíduo adulto ou ambíguo impede finalização sem classificar criança pelo catálogo atual', () => {
  for (const [namespace, key] of [
    ['members', 'creations'],
    ['hub', 'ambiguous_comments'],
  ] as const) {
    const peer = receipt(namespace)
    expect(
      qualifyAdultRemovalPeerDestination({ ...peer, retained: { ...peer.retained, [key]: 1 } }),
    ).toEqual({ state: 'review_required', reason: 'unresolved_data' })
  }
})
