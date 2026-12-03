import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { Elysia } from 'elysia'
import { AdultRemovalPeerService } from '../../src/application/account-removal/adult-removal-peer.service'
import { AdultRemovalPurposeUnavailableError } from '../../src/domain/account-removal/purpose-source'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { adultRemovalPeerRoutes } from '../../src/interfaces/http/routes/adult-removal-peer.routes'
import { silentLogger } from '../fakes/in-memory'

const token = 'token-interno-de-teste'
function app(configured = true) {
  const internalToken = configured ? token : undefined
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
  )
  return {
    app: new Elysia()
      .onError(({ code, error, set }) => {
        const response = buildErrorResponse({ code, error, logger: silentLogger })
        set.status = response.status
        return response.body
      })
      .use(adultRemovalPeerRoutes({ service, internalToken })),
    calls: () => calls,
  }
}
const body = {
  purpose: 'adult_removal_peer_v2',
  namespace: 'members',
  operationId: randomUUID(),
  target: { kind: 'adult_account', accountId: randomUUID() },
  expectedPurposeHash: 'a'.repeat(64),
}
const post = (payload: unknown, headers: Record<string, string> = {}) =>
  new Request('http://members.test/members/internal/adult-removal/peer', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(payload),
  })

test('par Members exige o token configurado e recusa identidade de navegador', async () => {
  const f = app()
  expect((await f.app.handle(post(body))).status).toBe(401)
  expect(
    (await f.app.handle(post(body, { 'x-internal-token': 'outro-token-qualquer' }))).status,
  ).toBe(401)
  expect(
    (await f.app.handle(post(body, { 'x-internal-token': token, authorization: 'Bearer x' })))
      .status,
  ).toBe(401)
  expect(
    (await f.app.handle(post(body, { 'x-internal-token': token, 'x-auth-user-id': randomUUID() })))
      .status,
  ).toBe(401)
  expect(
    (await f.app.handle(post({ ...body, approved: true }, { 'x-internal-token': token }))).status,
  ).toBe(400)
  const unavailable = await f.app.handle(post(body, { 'x-internal-token': token }))
  expect(unavailable.status).toBe(503)
  expect(unavailable.headers.get('cache-control')).toBe('private, no-store')
  expect(f.calls()).toBe(1)
  // Sem token configurado (inclusive em dev) nada passa.
  const open = app(false)
  expect((await open.app.handle(post(body, { 'x-internal-token': token }))).status).toBe(401)
  expect(open.calls()).toBe(0)
})
