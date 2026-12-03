import { expect, test } from 'bun:test'
import {
  FINANCIAL_SOURCE_CHANGED_EVENT,
  PAYMENTS_SOURCE_CONSUMER_HEADER,
} from '@sistemazero/core/commerce'
import { handleGatewayPaymentWebhook } from '../../src/server/webhook'
import { createFakeRepo } from '../fakes/fake-db'

test('Funnel only acknowledges the exact durable event receipt and bypasses all legacy paid bookkeeping', async () => {
  const fake = createFakeRepo(),
    owner = 'actual-money-owner',
    token = 'owned-ingress-token',
    reference = {
      version: 1 as const,
      eventId: crypto.randomUUID(),
      source: { kind: 'payment' as const, id: crypto.randomUUID() },
      consumerId: owner,
      sourceVersion: 1,
      snapshotHash: 'b'.repeat(64),
    },
    delivery = crypto.randomUUID()
  fake.repo.isWebhookProcessed = async () => {
    throw new Error('Legacy dedupe cannot hide financial work')
  }
  fake.repo.markWebhookProcessed = async () => {
    throw new Error('Financial work has its own durable ledger')
  }
  let result: { status: number; body: unknown } = {
      status: 202,
      body: { ok: true, eventId: reference.eventId, duplicate: false },
    },
    calls = 0
  function call(data: unknown = reference, headerToken = token, id: string = delivery) {
    return handleGatewayPaymentWebhook(
      new Request('http://owned.test.invalid/api/webhooks/payments', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-internal-token': headerToken,
          'x-delivery-id': id,
          [PAYMENTS_SOURCE_CONSUMER_HEADER]: owner,
        },
        body: JSON.stringify({ id: delivery, event: FINANCIAL_SOURCE_CHANGED_EVENT, data }),
      }),
      {
        repo: fake.repo,
        internalToken: token,
        fulfill: async () => {
          throw new Error('Not a paid delivery')
        },
        recordFinancialSource: async (value) => {
          expect(value).toEqual(reference)
          calls++
          return result
        },
      },
    )
  }
  expect((await call(reference, 'wrong')).status).toBe(401)
  expect((await call({ ...reference, consumerId: 'forged' })).status).toBe(403)
  expect((await call(reference, token, 'changed-delivery')).status).toBe(400)
  expect((await call({ ...reference, snapshotHash: 'invalid' })).status).toBe(400)
  expect(calls).toBe(0)
  for (const response of [
    { status: 500, body: { ok: true } },
    { status: 200, body: { ok: true } },
    { status: 202, body: { ok: true } },
    { status: 202, body: { ok: true, eventId: crypto.randomUUID(), duplicate: false } },
    { status: 202, body: { ok: true, eventId: reference.eventId, duplicate: 'false' } },
  ]) {
    result = response
    expect((await call()).status).toBe(503)
  }
  result = { status: 202, body: { ok: true, eventId: reference.eventId, duplicate: false } }
  expect((await call()).status).toBe(202)
  result.body = { ...(result.body as object), duplicate: true }
  expect((await call()).status).toBe(202)
})
