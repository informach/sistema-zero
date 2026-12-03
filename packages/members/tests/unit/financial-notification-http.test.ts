import { expect, test } from 'bun:test'
import {
  FINANCIAL_SOURCE_NOTIFICATION_MAX_BYTES,
  type FinancialSourceReference,
  PAYMENTS_SOURCE_CONSUMER_HEADER,
} from '@sistemazero/core/commerce'
import { buildApp, signedWebhookHeaders } from '../helpers'

test('notification HTTP authenticates exact bytes, owner and event before touching the durable port', async () => {
  const token = 'controlled-notification-token',
    owner = 'actual-money-owner',
    path = '/members/webhooks/financial-source',
    reference: FinancialSourceReference = {
      version: 1,
      eventId: crypto.randomUUID(),
      source: { kind: 'payment', id: crypto.randomUUID() },
      consumerId: owner,
      sourceVersion: 1,
      snapshotHash: 'b'.repeat(64),
    }
  let calls = 0
  const http = buildApp({
    internalToken: token,
    financialNotifications: {
      async record(value, context) {
        expect(value).toEqual(reference)
        expect(context).toEqual({ expectedConsumerId: owner })
        calls++
        return { duplicate: calls > 1 }
      },
    },
  })
  function call(
    body: unknown = reference,
    patch: Record<string, string> = {},
    id = reference.eventId,
  ) {
    const raw = typeof body === 'string' ? body : JSON.stringify(body)
    return http.app.handle(
      new Request(`http://owned.test.invalid${path}`, {
        method: 'POST',
        body: raw,
        headers: {
          ...signedWebhookHeaders(path, raw, id),
          'x-internal-token': token,
          'x-consumer-id': owner,
          [PAYMENTS_SOURCE_CONSUMER_HEADER]: owner,
          ...patch,
        },
      }),
    )
  }
  expect((await call(reference, { 'x-signature': 'invalid' })).status).toBe(401)
  expect((await call(reference, { 'x-internal-token': 'wrong' })).status).toBe(401)
  expect((await call(reference, { 'x-consumer-id': 'other' })).status).toBe(401)
  expect((await call({ ...reference, consumerId: 'other' })).status).toBe(403)
  expect((await call({ ...reference, source: { kind: 'payment', id: 'invalid' } })).status).toBe(
    422,
  )
  expect((await call(reference, {}, crypto.randomUUID())).status).toBe(422)
  expect((await call(`${' '.repeat(FINANCIAL_SOURCE_NOTIFICATION_MAX_BYTES)}{}`)).status).toBe(413)
  expect(calls).toBe(0)
  await http.processed.markProcessed(reference.eventId)
  expect(await (await call()).json()).toEqual({
    ok: true,
    eventId: reference.eventId,
    duplicate: false,
  })
  expect(await (await call()).json()).toEqual({
    ok: true,
    eventId: reference.eventId,
    duplicate: true,
  })
  expect(calls).toBe(2)
  expect(http.hubCalls).toHaveLength(0)
  const unconfigured = buildApp({ internalToken: token })
  const raw = JSON.stringify(reference)
  expect(
    (
      await unconfigured.app.handle(
        new Request(`http://owned.test.invalid${path}`, {
          method: 'POST',
          body: raw,
          headers: {
            ...signedWebhookHeaders(path, raw, reference.eventId),
            'x-internal-token': token,
            'x-consumer-id': owner,
            [PAYMENTS_SOURCE_CONSUMER_HEADER]: owner,
          },
        }),
      )
    ).status,
  ).toBe(503)
})
