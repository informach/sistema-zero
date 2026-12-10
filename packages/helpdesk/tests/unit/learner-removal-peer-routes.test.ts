import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { LearnerRemovalPeerService } from '../../src/application/account-removal/learner-removal-peer.service'
import { LearnerRemovalPurposeUnavailableError } from '../../src/domain/learner-removal-errors'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { learnerRemovalPeerRoutes } from '../../src/interfaces/http/routes/learner-removal-peer.routes'

/** ExclusÃ£o do perfil da crianÃ§a, lado helpdesk: sÃ³ chamadas internas, sem identidade de pessoa. */
const token = 'token-interno-de-teste'
const logger = createLogger({ level: 'error' })

function setup() {
  let reads = 0
  const service = new LearnerRemovalPeerService(
    {
      read: async () => {
        reads++
        throw new LearnerRemovalPurposeUnavailableError()
      },
    },
    { purge: async () => Promise.reject(new Error('nÃ£o deveria chegar')) },
    () => new Date(),
  )
  const app = new Elysia()
    .onError(({ code, error, set }) => {
      const response = buildErrorResponse({ code, error, logger })
      set.status = response.status
      return response.body
    })
    .use(
      learnerRemovalPeerRoutes({
        service,
        internalToken: token,
      }),
    )
  const post = (path: string, payload: unknown, headers: Record<string, string> = {}) =>
    app.handle(
      new Request(`http://hub.test${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify(payload),
      }),
    )
  return { post, reads: () => reads }
}

test('o par exige o token interno, recusa identidade de pessoa e o propÃ³sito indisponÃ­vel vira 503', async () => {
  const f = setup()
  const body = {
    purpose: 'learner_removal_peer_v1',
    namespace: 'helpdesk',
    operationId: randomUUID(),
    target: { kind: 'learner_profile', profileId: randomUUID() },
    expectedPurposeHash: 'a'.repeat(64),
  }
  const path = '/helpdesk/internal/learner-removal/peer'
  expect((await f.post(path, body)).status).toBe(401)
  expect(
    (await f.post(path, body, { 'x-internal-token': token, authorization: 'Bearer x' })).status,
  ).toBe(401)
  expect(
    (await f.post(path, body, { 'x-internal-token': token, 'x-auth-user-id': randomUUID() }))
      .status,
  ).toBe(401)
  const unavailable = await f.post(path, body, { 'x-internal-token': token })
  expect(unavailable.status).toBe(503)
  expect(unavailable.headers.get('cache-control')).toBe('private, no-store')
  expect(f.reads()).toBe(1)
})
