import { expect, test } from 'bun:test'
import { ForbiddenError } from '@sistemazero/core/http'
import { AdminService } from '../src/application/admin.service'
import { createServer } from '../src/interfaces/http/server'
import { FakeGateway, makeEngine, silentLogger } from './fakes'

const id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  sid = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
const headers = {
  'x-internal-token': 'qa-ai-token-1234567890',
  'x-auth-user-id': id,
  'x-auth-user-role': 'admin',
  'x-auth-user-status': 'active',
  'x-auth-regular-session-id': sid,
  'x-auth-session-expires-at': new Date(Date.now() + 60000).toISOString(),
}
function server(failure: 'deny' | 'unavailable') {
  const { engine, settings, ledger, pauses } = makeEngine({ gateway: new FakeGateway() })
  return createServer({
    logger: silentLogger,
    internalToken: headers['x-internal-token'],
    requireStaff: true,
    maxBodyBytes: 1024 * 1024,
    readiness: async () => ({ ready: true, checks: {} }),
    engine,
    admin: new AdminService({ settings, ledger, pauses }),
    adminAuthority: {
      async capture() {
        if (failure === 'deny') throw new ForbiddenError('QA revoked')
        throw new Error('QA Auth outage')
      },
    },
  })
}
test('stale active admin JWT cannot read after the current session source denies', async () => {
  expect(
    (await server('deny').handle(new Request('http://ai.test/ai/admin/settings', { headers })))
      .status,
  ).toBe(403)
})
test('missing regular SID is rejected before a current-source request', async () => {
  const missing = new Headers(headers)
  missing.delete('x-auth-regular-session-id')
  expect(
    (
      await server('deny').handle(
        new Request('http://ai.test/ai/admin/settings', { headers: missing }),
      )
    ).status,
  ).toBe(401)
})
test('current source outage cannot read settings with an older JWT', async () => {
  expect(
    (
      await server('unavailable').handle(
        new Request('http://ai.test/ai/admin/settings', { headers }),
      )
    ).status,
  ).toBe(503)
})
