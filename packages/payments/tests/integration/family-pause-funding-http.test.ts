import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  FAMILY_PAUSE_FUNDING_PATH,
  type FamilyPauseFundingRequest,
} from '@sistemazero/core/family-commerce/pause-return'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import type { FamilyFundingFactsReader } from '../../src/domain/subscription-pause/family-funding-facts.port'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { storeRawBody } from '../../src/interfaces/http/raw-body'
import { familyFundingFactsRoutes } from '../../src/interfaces/http/routes/family-funding-facts.routes'
import { silentLogger } from '../fakes/in-memory'

const secret = 'fam24-test-only-secret'
const internalToken = 'fam24-funding-internal-token'
function fixture(reader?: FamilyFundingFactsReader) {
  return new Elysia()
    .onParse(async ({ request, contentType }) => {
      if (contentType === 'application/json') {
        const raw = await request.text()
        storeRawBody(request, raw)
        return JSON.parse(raw)
      }
    })
    .onError(({ code, error, set }) => {
      const failure = buildErrorResponse({ code, error, logger: silentLogger })
      set.status = failure.status
      return failure.body
    })
    .get('/public', () => ({ ok: true }))
    .use(
      familyFundingFactsRoutes({
        internalToken,
        auth: {
          consumers: {
            findById: async (id) => ({
              id,
              name: id,
              hmacSecret: secret,
              allowedCidrs: ['127.0.0.1/32'],
              isActive: true,
            }),
            findSubscribers: async () => [],
          },
          logger: silentLogger,
          trustProxy: true,
          trustedProxyHops: 1,
          hmacToleranceSeconds: 300,
        },
        rateLimiter: { check: () => ({ allowed: true, retryAfterSeconds: 0 }) },
        ...(reader ? { reader } : {}),
      }),
    )
}
function input(): FamilyPauseFundingRequest {
  return {
    purpose: 'family_pause_funding_v1',
    operationId: randomUUID(),
    consumerId: 'funnel',
    familyId: randomUUID(),
    targets: [
      {
        kind: 'payment',
        paymentId: randomUUID(),
        orderId: randomUUID(),
        chargeId: randomUUID(),
        subscriptionId: null,
      },
    ],
  }
}
function request(
  body: unknown,
  consumer = 'funnel',
  headers: Record<string, string> = {},
  query = '',
) {
  const raw = typeof body === 'string' ? body : JSON.stringify(body)
  const timestamp = Math.floor(Date.now() / 1000)
  return new Request(`http://payments.test${FAMILY_PAUSE_FUNDING_PATH}${query}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-forwarded-for': '127.0.0.1',
      'x-consumer-id': consumer,
      'x-internal-token': internalToken,
      'x-payments-funding-source': 'funnel',
      'x-signature': `t=${timestamp},v1=${signHmac(secret, canonicalHmacMessage({ method: 'POST', path: FAMILY_PAUSE_FUNDING_PATH, body: raw }), timestamp)}`,
      ...headers,
    },
    body: raw,
  })
}
test('FAM24 funding HTTP: consumer Funnel autenticado, eco real e no-store só no path privado', async () => {
  const observed: FamilyPauseFundingRequest[] = []
  const app = fixture({
    read: async (request) => {
      observed.push(request)
      const checkedAt = new Date().toISOString()
      return {
        request,
        facts: request.targets.map((target) => ({
          target,
          resolution: 'absent',
          paymentStatus: null,
          paymentAmountCents: null,
          refundState: null,
          paidAt: null,
          period: null,
          creditState: null,
          creditAppliedAt: null,
          subscriptionStatus: null,
        })),
        checkedAt,
        validUntil: new Date(Date.parse(checkedAt) + 2000).toISOString(),
      }
    },
  })
  const body = input(),
    answer = await app.handle(request(body))
  expect(answer.status).toBe(200)
  expect(answer.headers.get('cache-control')).toBe('private, no-store')
  expect(observed).toEqual([body])
  expect(
    (await app.handle(new Request('http://payments.test/public'))).headers.get('cache-control'),
  ).toBeNull()
})
test('FAM24 funding HTTP: versões/fonte ausentes, query, humanos e outro consumer não viram fatos vazios', async () => {
  const app = fixture()
  for (const [req, status] of [
    [request(input()), 503],
    [request(input(), 'other'), 403],
    [request(input(), 'funnel', {}, '?alias=1'), 400],
    [request(input(), 'funnel', { authorization: 'Bearer human' }), 400],
    [request(input(), 'funnel', { 'x-auth-user-id': randomUUID() }), 400],
    [request({ ...input(), extra: true }), 400],
    [request(input(), 'funnel', { 'x-signature': 'invalid' }), 401],
    [request(input(), 'funnel', { 'x-internal-token': '' }), 401],
    [request(input(), 'funnel', { 'x-payments-funding-source': '' }), 403],
    [request('{'), 400],
  ] as const) {
    const response = await app.handle(req)
    expect(response.status).toBe(status)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  }
})
