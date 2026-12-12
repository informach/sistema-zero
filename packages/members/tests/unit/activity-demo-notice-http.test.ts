import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  DEMO_RETENTION_NOTICE_PURPOSE,
  DEMO_RETENTION_RECIPIENT_PATH,
} from '@sistemazero/core/activity-demo-notice'
import {
  DEMO_NOTICE_POLICY,
  DEMO_NOTICE_TEMPLATE,
  DemoNoticeRecordSchema,
  DemoNoticeWindow,
} from '../../src/domain/activity-demos/notice'
import { createActivityDemoNoticeHttpGateway } from '../../src/infrastructure/gateways/activity-demo-notice-http.gateway'

test('demo notice honors elapsed source lease with a frozen civil clock', async () => {
  const at = Date.parse('2026-12-01T12:00:00Z')
  const window = new DemoNoticeWindow(() => new Date(at))
  window.narrow(new Date(at).toISOString(), new Date(at + 60).toISOString())
  await Bun.sleep(80)
  expect(() => window.assertCurrent()).toThrow()
})

function record() {
  return DemoNoticeRecordSchema.parse({
    version: 1,
    policy: DEMO_NOTICE_POLICY,
    request: {
      purpose: DEMO_RETENTION_NOTICE_PURPOSE,
      operationId: randomUUID(),
      accountId: randomUUID(),
      demoId: randomUUID(),
      coverageEndedAt: '2026-01-01T00:00:00Z',
      retentionEligibleAt: '2027-01-01T00:00:00Z',
    },
    accountCreatedAt: '2026-01-01T00:00:00.000001Z',
    recipient: { name: 'QA Owner', email: 'owner@example.test' },
    variables: {},
    status: 'prepared',
    messageId: null,
    deliveredAt: null,
  })
}
test('an invalid/future source frame closes the original window permanently', () => {
  let at = Date.parse('2026-12-05T12:00:00Z')
  const window = new DemoNoticeWindow(() => new Date(at))
  expect(() =>
    window.narrow(new Date(at + 1).toISOString(), new Date(at + 1000).toISOString()),
  ).toThrow()
  at += 100
  expect(() => window.assertCurrent()).toThrow()
})
test('notice source is exact, private, and uses the original window before the RPC', async () => {
  const prepared = record(),
    now = Date.parse('2026-12-05T12:00:00Z')
  let at = now
  const calls: Array<{ url: string; init?: RequestInit }> = []
  const client = createActivityDemoNoticeHttpGateway({
    gatewayUrl: 'https://gateway.test',
    hmacSecret: 'qa-members-secret',
    clock: () => new Date(at),
    fetchImpl: async (input, init) => {
      calls.push({ url: String(input), init })
      return Response.json({
        state: 'resolved',
        request: prepared.request,
        accountCreatedAt: prepared.accountCreatedAt,
        userVersion: 1,
        recipient: prepared.recipient,
        checkedAt: new Date(now).toISOString(),
        validUntil: new Date(now + 2000).toISOString(),
      })
    },
  })
  const window = new DemoNoticeWindow(() => new Date(at))
  at += 1500
  expect((await client.recipient.read(prepared.request, window)).state).toBe('resolved')
  expect(calls[0]?.url).toBe(`https://gateway.test${DEMO_RETENTION_RECIPIENT_PATH}`)
  expect(calls[0]?.init).toMatchObject({ cache: 'no-store', redirect: 'error' })
  const headers = new Headers(calls[0]?.init?.headers)
  expect(headers.get('x-consumer-id')).toBe('members')
  expect(headers.get('authorization')).toBeNull()
  expect(headers.get('x-signature')).toContain('v1=')
  at = now + 2000
  await expect(client.recipient.read(prepared.request, window)).rejects.toThrow()
  expect(calls).toHaveLength(1)
})
test('intent lookup never enqueues and rejects another recipient or message id', async () => {
  const prepared = record(),
    messageId = randomUUID()
  let other = false
  const paths: string[] = []
  const now = new Date('2026-12-05T12:00:00Z')
  const client = createActivityDemoNoticeHttpGateway({
    gatewayUrl: 'https://gateway.test',
    hmacSecret: 'qa-members-secret',
    clock: () => now,
    fetchImpl: async (input) => {
      paths.push(new URL(String(input)).pathname)
      return Response.json({
        state: 'found',
        message: {
          id: messageId,
          channel: 'email',
          templateKey: DEMO_NOTICE_TEMPLATE,
          status: 'QUEUED',
          recipient: other
            ? { ...prepared.recipient, email: 'someone-else@example.test' }
            : prepared.recipient,
          deliveredAt: null,
          readAt: null,
        },
      })
    },
  })
  expect((await client.messaging.lookup(prepared, new DemoNoticeWindow(() => now)))?.status).toBe(
    'QUEUED',
  )
  other = true
  await expect(client.messaging.lookup(prepared, new DemoNoticeWindow(() => now))).rejects.toThrow()
  expect(paths).toEqual(['/messaging/intents/status', '/messaging/intents/status'])
})
test('READ without an earlier delivered webhook is still a factual read receipt', async () => {
  const prepared = record(),
    now = new Date('2026-12-05T12:00:00Z')
  const client = createActivityDemoNoticeHttpGateway({
    gatewayUrl: 'https://gateway.test',
    hmacSecret: 'qa-members-secret',
    clock: () => now,
    fetchImpl: async () =>
      Response.json({
        state: 'found',
        message: {
          id: randomUUID(),
          channel: 'email',
          templateKey: DEMO_NOTICE_TEMPLATE,
          status: 'READ',
          recipient: prepared.recipient,
          deliveredAt: null,
          readAt: now.toISOString(),
        },
      }),
  })
  expect(
    (await client.messaging.lookup(prepared, new DemoNoticeWindow(() => now)))?.deliveredAt,
  ).toBe(now.toISOString())
})
