import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  AdultRemovalPeerRequestSchema,
  canonicalAdultRemovalPeerRecord,
} from '../src/account-removal/peer'

const command = {
  purpose: 'adult_removal_peer_v2',
  namespace: 'members',
  operationId: randomUUID(),
  target: { kind: 'adult_account', accountId: randomUUID() },
  expectedPurposeHash: 'a'.repeat(64),
} as const

test('pedido ao par é estrito: sem ator, aprovação ou namespace desconhecido', () => {
  expect(AdultRemovalPeerRequestSchema.safeParse(command).success).toBe(true)
  expect(AdultRemovalPeerRequestSchema.safeParse({ ...command, approved: true }).success).toBe(
    false,
  )
  expect(AdultRemovalPeerRequestSchema.safeParse({ ...command, namespace: 'auth' }).success).toBe(
    false,
  )
  expect(
    AdultRemovalPeerRequestSchema.safeParse({
      ...command,
      actor: { userId: randomUUID(), sessionId: randomUUID() },
    }).success,
  ).toBe(false)
})

test('hash do recibo não depende da ordem das contagens', () => {
  const base = {
    command,
    requestHash: 'b'.repeat(64),
    policy: 'members-adult-namespace-v1',
    completedAt: '2026-12-01T12:00:00.000Z',
  }
  expect(
    canonicalAdultRemovalPeerRecord({ ...base, deleted: { a: 1, b: 2 }, retained: { z: 0, c: 3 } }),
  ).toBe(
    canonicalAdultRemovalPeerRecord({ ...base, deleted: { b: 2, a: 1 }, retained: { c: 3, z: 0 } }),
  )
  expect(() =>
    canonicalAdultRemovalPeerRecord({ ...base, deleted: { 'Tabela X': 1 }, retained: {} }),
  ).toThrow()
})
