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

test('hash do recibo do par é recalculável só a partir do recibo', async () => {
  const { sha256Hex } = await import('../src/security')
  const { canonicalAdultRemovalPeerRequest, adultRemovalPeerReceiptHash } = await import(
    '../src/account-removal/peer'
  )
  const record = {
      command,
      requestHash: sha256Hex(canonicalAdultRemovalPeerRequest(command)),
      policy: 'members-adult-namespace-v1',
      completedAt: '2026-12-01T12:00:00.000Z',
      deleted: { b: 2, a: 1 },
      retained: { c: 0 },
    },
    receiptHash = sha256Hex(canonicalAdultRemovalPeerRecord(record)),
    receipt = {
      namespace: 'members' as const,
      operationId: command.operationId,
      target: command.target,
      state: 'peer_purged' as const,
      purposeHash: command.expectedPurposeHash,
      policy: record.policy,
      receiptHash,
      completedAt: record.completedAt,
      deleted: record.deleted,
      retained: record.retained,
    }
  expect(adultRemovalPeerReceiptHash(receipt)).toBe(receiptHash)
  expect(adultRemovalPeerReceiptHash({ ...receipt, deleted: { a: 0, b: 2 } })).not.toBe(receiptHash)
})
