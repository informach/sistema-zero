/** HTTP parser/error policy real; repository sentinel is an explicit double, no SQL/Auth evidence. */
import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { ParentReportDeliveryService } from '../src/application/internal/parent-report-delivery.service'
import { ParentReportDeliveryUnavailableError } from '../src/domain/profile/parent-report-delivery.errors'
import { buildErrorResponse } from '../src/interfaces/http/error-handler'
import { parentReportDeliveryRoutes } from '../src/interfaces/http/routes/parent-report-delivery.routes'

function app() {
  let calls = 0
  const service = new ParentReportDeliveryService({
    async candidates() {
      calls++
      throw new ParentReportDeliveryUnavailableError()
    },
    async authorize() {
      calls++
      throw new ParentReportDeliveryUnavailableError()
    },
  })
  const http = new Elysia()
    .onError(({ code, error, set }) => {
      const mapped = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
      set.status = mapped.status
      return mapped.body
    })
    .use(parentReportDeliveryRoutes({ service, internalToken: 'private-test-token' }))
    .get('/other-source', () => ({ ok: true }))
  const send = (body: string, token = 'private-test-token') =>
    http.handle(
      new Request('http://auth.test/auth/internal/parent-report-authorization', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-consumer-id': 'members',
          'x-internal-token': token,
        },
        body,
      }),
    )
  return {
    send,
    calls: () => calls,
    other: () => http.handle(new Request('http://auth.test/other-source')),
  }
}
test('invalid JSON remains private before transformation/authentication and never calls the source', async () => {
  const fixture = app(),
    response = await fixture.send('{"')
  expect(response.status).toBe(400)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(fixture.calls()).toBe(0)
})
test('authentication and unavailable errors retain private cache policy', async () => {
  const fixture = app(),
    at = Date.now(),
    body = JSON.stringify({
      purpose: 'weekly_parent_report_v1',
      operationId: randomUUID(),
      guardianId: randomUUID(),
      profileIds: [randomUUID()],
      window: {
        checkedAt: new Date(at).toISOString(),
        validUntil: new Date(at + 2000).toISOString(),
      },
    })
  for (const [token, status] of [
    ['wrong-token', 401],
    ['private-test-token', 503],
  ] as const) {
    const response = await fixture.send(body, token)
    expect(response.status).toBe(status)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  }
  expect(fixture.calls()).toBe(1)
})
test('the private source plugin does not change caching of unrelated routes', async () => {
  const response = await app().other()
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBeNull()
})
