import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { FamilyPauseReturnRequest } from '@sistemazero/core/family-commerce/pause-return'
import { handlePaidFamilyBasePresence } from '../../src/server/family-order/paid-base-presence.http'

const token = 'test-only-private-funnel-token'
function input(): FamilyPauseReturnRequest {
  return {
    purpose: 'family_pause_return_v1',
    operationId: randomUUID(),
    consumerId: 'funnel',
    familyId: randomUUID(),
    sourceOrderId: randomUUID(),
    sourceSubscriptionId: randomUUID(),
  }
}
function request(body: unknown, headers: Record<string, string> = {}, query = '') {
  return new Request(`https://funnel.test/api/internal/family-orders/paid-base-presence${query}`, {
    method: 'POST',
    headers: { 'x-internal-token': token, 'x-funnel-internal-consumer': 'payments', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}
test('FAM24 HTTP presença usa somente consumidor privado e janela iniciada antesparse', async () => {
  const calls: FamilyPauseReturnRequest[] = []
  const body = input()
  const response = await handlePaidFamilyBasePresence(request(body), {
    internalToken: token,
    source: {
      read: async (request, window) => {
        if (!window) throw new Error('Janela original ausente.')
        calls.push(request)
        return {
          request,
          complete: true,
          hasFundedBase: false,
          checkedAt: window.checkedAt,
          validUntil: window.validUntil,
        }
      },
    },
  })
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(calls).toEqual([body])
})
test('FAM24 HTTP presença: não publica falso ausente em erro, aliases, humano ou fonte ausente', async () => {
  let calls = 0
  const source = {
    read: async () => {
      calls++
      throw new Error('query/segredo/contato canário')
    },
  }
  for (const [req, status] of [
    [request(input(), { 'x-internal-token': 'wrong' }), 401],
    [request(input(), { 'x-funnel-internal-consumer': 'other' }), 403],
    [request(input(), { authorization: 'Bearer human' }), 400],
    [request(input(), { 'x-auth-user-id': randomUUID() }), 400],
    [request(input(), {}, '?family=other'), 400],
    [request({ ...input(), alias: true }), 400],
    [request('{'), 400],
    [request(input(), { 'content-length': '70000' }), 413],
    [request(input()), 503],
  ] as const) {
    const response = await handlePaidFamilyBasePresence(req, { internalToken: token, source })
    expect(response.status).toBe(status)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.text()).not.toContain('canário')
  }
  expect(calls).toBe(1)
})
