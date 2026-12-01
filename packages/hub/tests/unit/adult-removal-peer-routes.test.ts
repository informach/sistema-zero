import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { AdultRemovalPeerService } from '../../src/application/account-removal/adult-removal-peer.service'
import { AdultRemovalPurposeUnavailableError } from '../../src/domain/account-removal/adult-removal'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { adultRemovalPeerRoutes } from '../../src/interfaces/http/routes/adult-removal-peer.routes'

const token = 'token-interno-de-teste'
const logger = createLogger({ level: 'error' })
test('par Hub exige o token interno e recusa identidade de navegador', async () => {
  let calls = 0
  const service = new AdultRemovalPeerService(
      {
        read: async () => {
          calls++
          throw new AdultRemovalPurposeUnavailableError()
        },
      },
      { purge: async () => Promise.reject(new Error('não deveria chegar')) },
      () => new Date(),
    ),
    app = new Elysia()
      .onError(({ code, error, set }) => {
        const response = buildErrorResponse({ code, error, logger })
        set.status = response.status
        return response.body
      })
      .use(adultRemovalPeerRoutes({ service, internalToken: token })),
    body = {
      purpose: 'adult_removal_peer_v2',
      namespace: 'hub',
      operationId: randomUUID(),
      target: { kind: 'adult_account', accountId: randomUUID() },
      expectedPurposeHash: 'a'.repeat(64),
    },
    post = (payload: unknown, headers: Record<string, string> = {}) =>
      app.handle(
        new Request('http://hub.test/hub/internal/adult-removal/peer', {
          method: 'POST',
          headers: { 'content-type': 'application/json', ...headers },
          body: JSON.stringify(payload),
        }),
      )
  expect((await post(body)).status).toBe(401)
  expect((await post(body, { 'x-internal-token': token, authorization: 'Bearer x' })).status).toBe(
    401,
  )
  expect(
    (await post(body, { 'x-internal-token': token, 'x-auth-user-id': randomUUID() })).status,
  ).toBe(401)
  expect((await post({ ...body, approved: true }, { 'x-internal-token': token })).status).toBe(400)
  const unavailable = await post(body, { 'x-internal-token': token })
  expect(unavailable.status).toBe(503)
  expect(unavailable.headers.get('cache-control')).toBe('private, no-store')
  expect(calls).toBe(1)
})
