import { expect, test } from 'bun:test'
import { Message } from '../../src/domain/message/message.aggregate'
import { buildApp, postJson } from '../helpers'

test('consumer intent lookup is read-only, scoped, strict, and distinguishes missing from queued/delivered', async () => {
  const { app, messages } = buildApp({ internalToken: 'qa-internal-messaging' })
  const body = { idempotencyKey: 'demo-notice-qa' }
  const headers = { 'x-internal-token': 'qa-internal-messaging', 'x-consumer-id': 'members' }
  const request = (value: unknown = body, auth = headers) =>
    app.handle(postJson('/messaging/intents/status', value, auth))
  expect(await (await request()).json()).toEqual({ state: 'missing' })
  expect(messages.store.size).toBe(0)
  const message = Message.create({
    id: crypto.randomUUID(),
    channel: 'email',
    templateKey: 'activity-demo-retention',
    recipient: { name: 'QA Owner', email: 'owner@example.test' },
    renderedSubject: 'Aviso',
    renderedBody: 'Aviso QA',
    consumerId: 'members',
    idempotencyKey: body.idempotencyKey,
    now: new Date('2026-12-05T12:00:00Z'),
  })
  await messages.create(message)
  expect(await (await request()).json()).toMatchObject({
    state: 'found',
    message: { id: message.id, status: 'QUEUED' },
  })
  expect(await (await request(body, { ...headers, 'x-consumer-id': 'other' })).json()).toEqual({
    state: 'missing',
  })
  expect(messages.store.size).toBe(1)
  expect(message.status).toBe('QUEUED')
  message.startSending()
  message.markSent({ providerMessageId: 'qa-provider', sentAt: new Date('2026-12-05T12:00:00Z') })
  message.markDelivered(new Date('2026-12-05T12:00:01Z'))
  await messages.update(message)
  expect(await (await request()).json()).toMatchObject({
    state: 'found',
    message: { id: message.id, status: 'DELIVERED' },
  })
  expect((await request({ ...body, accountId: crypto.randomUUID() })).status).toBe(400)
  const unauthorized = await request(body, { ...headers, 'x-internal-token': 'wrong' })
  expect(unauthorized.status).toBe(401)
  expect(unauthorized.headers.get('cache-control')).toBe('private, no-store')
})
