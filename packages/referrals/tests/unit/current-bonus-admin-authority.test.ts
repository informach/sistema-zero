import { expect, test } from 'bun:test'
import type { OwnRegularSessionRequest } from '@sistemazero/core/account-session'
import { CurrentBonusAdminAuthority } from '../../src/domain/current-bonus-admin-authority'
import { evidence, financialFact, uuid } from '../support/bonus-financial-facts'

const actor = {
  userId: uuid('11'),
  sessionId: uuid('12'),
  sessionExpiresAt: new Date(Date.now() + 60000).toISOString(),
}
const input = {
  actor,
  id: uuid('13'),
  kind: 'settlement' as const,
  body: { operationId: uuid('14'), amountCents: 100, reference: 'Acordo privado' },
}
const response = (
  request: OwnRegularSessionRequest,
  at: number,
  role: 'admin' | 'staff' = 'admin',
) => ({
  state: 'resolved',
  request,
  accountId: actor.userId,
  role,
  userVersion: 2,
  checkedAt: new Date(at).toISOString(),
  validUntil: new Date(at + 2000).toISOString(),
})
test('current Auth staff role rejects stale admin JWT; actor/session echo and exact operation are mandatory', async () => {
  let refused = false
  try {
    await CurrentBonusAdminAuthority.capture({
      ...input,
      read: async (request) => response(request, Date.now(), 'staff'),
    })
  } catch {
    refused = true
  }
  expect(refused).toBe(true)
  refused = false
  try {
    await CurrentBonusAdminAuthority.capture({
      ...input,
      read: async (request) => ({
        ...response(request, Date.now()),
        request: { ...request, actor: { ...request.actor, sessionId: uuid('99') } },
      }),
    })
  } catch {
    refused = true
  }
  expect(refused).toBe(true)
  const proof = await CurrentBonusAdminAuthority.capture({
    ...input,
    read: async (request) => response(request, Date.now()),
  })
  expect(() => proof.assertFor(actor.userId, input.id, input.kind, input.body)).not.toThrow()
  expect(() =>
    proof.assertFor(actor.userId, input.id, input.kind, { ...input.body, amountCents: 101 }),
  ).toThrow()
  expect(() => proof.assertFor(uuid('98'), input.id, input.kind, input.body)).toThrow()
})
test('JWT expiration narrows original Auth/Payments window; closed/reversed time never reopens it', async () => {
  let at = Date.now()
  const proof = await CurrentBonusAdminAuthority.capture({
    ...input,
    actor: { ...actor, sessionExpiresAt: new Date(at + 100).toISOString() },
    clock: () => at,
    read: async (request) => response(request, at),
  })
  const clipped = proof.clip(evidence(financialFact()))
  expect(Date.parse(clipped.validUntil)).toBe(at + 100)
  at += 100
  expect(() => clipped.assertCurrent()).toThrow()
  at -= 100
  expect(() => proof.assertCurrent()).toThrow()
})
