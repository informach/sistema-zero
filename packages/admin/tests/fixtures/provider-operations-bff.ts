import { beforeEach, expect, mock, test } from 'bun:test'
import { NextResponse } from 'next/server'
import type { CallOpts } from '../../src/server/gateway'

mock.module('server-only', () => ({}))
let allowed = true
const guards: boolean[] = [],
  calls: { path: string; options: CallOpts }[] = []
let reply: { status: number; body: unknown } | null = null
mock.module('../../src/server/local-admin-session', () => ({
  requireLocalAdminSession: async (_message: string, options?: { allowStaff?: boolean }) => {
    guards.push(options?.allowStaff ?? false)
    return allowed
      ? { id: 'qa-admin', role: 'admin' }
      : NextResponse.json({ error: { code: 'FORBIDDEN', message: 'Denied' } }, { status: 403 })
  },
}))
mock.module('../../src/server/gateway', () => ({
  gatewayFetch: async (path: string, options: CallOpts = {}) => {
    calls.push({ path, options })
    if (reply) return reply
    if (options.method === 'POST') {
      const body = options.body as { expectedVersion: string }
      return {
        status: 200,
        body: { receiptId: id, requestedVersion: (BigInt(body.expectedVersion) + 1n).toString() },
      }
    }
    return {
      status: 200,
      body: { items: [], total: 0, limit: options.query?.limit, offset: options.query?.offset },
    }
  },
}))
const list = await import('../../src/app/api/payments/creation-review/route')
const action = await import(
  '../../src/app/api/payments/creation-review/notifications/[id]/recheck/route'
)
const id = '550e8400-e29b-41d4-a716-446655440000'
const requestId = '550e8400-e29b-41d4-a716-446655440001'
const body = { expectedVersion: '9007199254740993', requestId }
const context = (value = id) => ({ params: Promise.resolve({ id: value }) })
const request = (raw = JSON.stringify(body), contentType = 'application/json') =>
  new Request(
    'https://admin.example.invalid/api/payments/creation-review/notifications/id/recheck',
    {
      method: 'POST',
      headers: { 'content-type': contentType },
      body: raw,
    },
  )
beforeEach(() => {
  allowed = true
  guards.length = 0
  calls.length = 0
  reply = null
})

test('BFF revalidates team/admin separation, exact generation, no-store and fixed gateway destination', async () => {
  const readRequest = new Request(
    'https://admin.example.invalid/api/payments/creation-review?kind=NOTIFICATION&limit=10&offset=20',
  )
  const read = await list.GET(readRequest)
  expect(read.status).toBe(200)
  expect(read.headers.get('cache-control')).toBe('private, no-store')
  const writeRequest = request()
  const write = await action.POST(writeRequest, context())
  expect(write.status).toBe(200)
  expect(await write.json()).toEqual({ receiptId: id, requestedVersion: '9007199254740994' })
  expect(guards).toEqual([true, false])
  expect(calls).toEqual([
    {
      path: '/payments/admin/creation-review',
      options: {
        query: { kind: 'NOTIFICATION', limit: 10, offset: 20 },
        signal: readRequest.signal,
      },
    },
    {
      path: `/payments/admin/creation-review/notifications/${id}/recheck`,
      options: { method: 'POST', body, signal: writeRequest.signal },
    },
  ])
})
test('denied session, malformed input, unknown fields and excessive bodies never reach the gateway', async () => {
  allowed = false
  expect((await list.GET(new Request('https://admin.example.invalid/?kind=CREATION'))).status).toBe(
    403,
  )
  expect((await action.POST(request(), context())).status).toBe(403)
  allowed = true
  for (const query of [
    'kind=NOTIFICATION&kind=CREATION',
    'kind=INVALID',
    'kind=CREATION&limit=101',
    'kind=CREATION&token=private',
  ]) {
    expect((await list.GET(new Request(`https://admin.example.invalid/?${query}`))).status).toBe(
      400,
    )
  }
  for (const payload of [
    { ...body, actorId: 'forged' },
    { ...body, token: 'private' },
    { ...body, expectedVersion: 'not-a-number' },
  ]) {
    expect((await action.POST(request(JSON.stringify(payload)), context())).status).toBe(400)
  }
  expect((await action.POST(request('{'), context())).status).toBe(400)
  expect((await action.POST(request('{}', 'text/plain'), context())).status).toBe(400)
  expect((await action.POST(request(), context('../auth'))).status).toBe(400)
  expect(
    (await action.POST(request(JSON.stringify({ padding: 'x'.repeat(2000) })), context())).status,
  ).toBe(413)
  expect(calls).toEqual([])
})
test('untrusted success cannot expose token/PII or acknowledge another receipt/generation', async () => {
  reply = {
    status: 200,
    body: { items: [], total: 0, limit: 20, offset: 0, token: 'private-provider-token' },
  }
  const read = await list.GET(new Request('https://admin.example.invalid/?kind=NOTIFICATION'))
  expect(read.status).toBe(502)
  expect(await read.text()).not.toContain('private-provider-token')
  for (const responseBody of [
    { receiptId: id, requestedVersion: '9007199254740994', token: 'private' },
    { receiptId: requestId, requestedVersion: '9007199254740994' },
    { receiptId: id, requestedVersion: '9007199254740993' },
    { receiptId: id, requestedVersion: 'not-a-number' },
  ]) {
    reply = { status: 200, body: responseBody }
    const write = await action.POST(request(), context())
    expect(write.status).toBe(502)
    expect(await write.text()).not.toContain('private')
  }
})
