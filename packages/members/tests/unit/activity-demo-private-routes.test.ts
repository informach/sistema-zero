import { expect, test } from 'bun:test'
import { Elysia } from 'elysia'
import { activityDemoPrivateRoutes } from '../../src/interfaces/http/routes/activity-demo-private.routes'

test('private cleanup is strict, HMAC consumer-only and unavailable token cannot expose a claim', async () => {
  let claims = 0
  const repository = {
    async claim() {
      claims++
      return null
    },
    async confirm() {
      throw new Error('unexpected confirm')
    },
    async fail() {
      throw new Error('unexpected fail')
    },
  }
  const app = new Elysia().use(
    activityDemoPrivateRoutes({ internalToken: 'private-test-token', repository }),
  )
  const request = (
    headers: Record<string, string>,
    body: unknown = { purpose: 'activity_demo_private_retirement_v1' },
  ) =>
    new Request('http://local/members/internal/activity-demo-private/claim', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    })
  const valid = { 'x-internal-token': 'private-test-token', 'x-consumer-id': 'member-shell' }
  const rejectedHeaders: Record<string, string>[] = [
    {},
    { ...valid, 'x-consumer-id': 'admin' },
    { ...valid, authorization: 'Bearer user' },
    { ...valid, 'x-auth-user-id': 'forged' },
  ]
  for (const headers of rejectedHeaders) {
    const reply = await app.handle(request(headers))
    expect(reply.status >= 400).toBe(true)
    expect(claims).toBe(0)
  }
  const malformed = await app.handle(
    request(valid, { purpose: 'activity_demo_private_retirement_v1', scope: 'ugc' }),
  )
  expect(malformed.status >= 400).toBe(true)
  expect(claims).toBe(0)
  const accepted = await app.handle(request(valid))
  expect(accepted.status).toBe(204)
  expect(accepted.headers.get('cache-control')).toBe('private, no-store')
  expect(claims).toBe(1)
  const missing = new Elysia().use(
    activityDemoPrivateRoutes({ internalToken: undefined, repository }),
  )
  expect((await missing.handle(request(valid))).status >= 400).toBe(true)
  expect(claims).toBe(1)
})
