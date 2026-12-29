import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { LearnerRemovalPeerService } from '../../src/application/account-removal/learner-removal-peer.service'
import { LearnerRemovalPurposeUnavailableError } from '../../src/domain/account-removal/learner-removal'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { learnerRemovalPeerRoutes } from '../../src/interfaces/http/routes/learner-removal-peer.routes'

/** Exclusão do perfil da criança, lado Hub: só chamadas internas, sem identidade de pessoa. */
const token = 'token-interno-de-teste'
const logger = createLogger({ level: 'error' })

function setup() {
  let reads = 0
  const completed: unknown[] = []
  const service = new LearnerRemovalPeerService(
    {
      read: async () => {
        reads++
        throw new LearnerRemovalPurposeUnavailableError()
      },
    },
    { purge: async () => Promise.reject(new Error('não deveria chegar')) },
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
        attachments: {
          claim: async () => null,
          complete: async (job) => {
            completed.push(job)
            return true
          },
          fail: async () => true,
        },
        objects: { claim: async () => null, complete: async () => true, fail: async () => true },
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
  return { post, completed, reads: () => reads }
}

test('o par exige o token interno, recusa identidade de pessoa e o propósito indisponível vira 503', async () => {
  const f = setup()
  const body = {
    purpose: 'learner_removal_peer_v1',
    namespace: 'hub',
    operationId: randomUUID(),
    target: { kind: 'learner_profile', profileId: randomUUID() },
    expectedPurposeHash: 'a'.repeat(64),
  }
  const path = '/hub/internal/learner-removal/peer'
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

test('a fila dos anexos: vazia responde 204; prefixo de outro perfil é recusado', async () => {
  const f = setup()
  const headers = { 'x-internal-token': token }
  expect((await f.post('/hub/internal/learner-attachment-cleanups/claim', {})).status).toBe(401)
  expect(
    (await f.post('/hub/internal/learner-attachment-cleanups/claim', {}, headers)).status,
  ).toBe(204)
  const profileId = randomUUID()
  const job = { profileId, prefix: `hub/${profileId}/`, attempts: 1 }
  expect(
    (
      await f.post(
        '/hub/internal/learner-attachment-cleanups/complete',
        { ...job, prefix: 'hub/' },
        headers,
      )
    ).status,
  ).toBe(400)
  expect(f.completed).toHaveLength(0)
  const ok = await f.post('/hub/internal/learner-attachment-cleanups/complete', job, headers)
  expect(ok.status).toBe(200)
  expect(await ok.json()).toEqual({ ok: true })
  expect(f.completed).toEqual([job])
})
