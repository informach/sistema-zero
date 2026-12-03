import { expect, test } from 'bun:test'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { AccessDeniedError } from '../src/domain/entitlement/entitlement.errors'
import { buildErrorResponse } from '../src/interfaces/http/error-handler'
import { hubAccessCheckRoutes } from '../src/interfaces/http/routes/hub-access-check.routes'

const request = {
  purpose: 'hub_access_check_v1',
  actor: {
    kind: 'adult_account',
    accountId: '11111111-1111-4111-8111-111111111111',
    sessionId: '22222222-2222-4222-8222-222222222222',
    sessionExpiresAt: '2027-01-01T00:00:00.000Z',
  },
  courseRefs: [],
  communityRefs: [],
}

test('consulta privada rejeita identidade em cabeçalhos, token ausente e campos de cobrança', async () => {
  let calls = 0
  const make = (token: string | undefined) =>
    new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
        set.status = result.status
        return result.body
      })
      .use(
        hubAccessCheckRoutes({
          internalToken: token,
          service: {
            execute: async () => {
              calls++
              throw new AccessDeniedError()
            },
          },
        }),
      )
  const read = (
    app: ReturnType<typeof make>,
    body: unknown = request,
    headers: Record<string, string> = {},
  ) =>
    app.handle(
      new Request('http://members/members/internal/hub-access-check', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-internal-token': 'secret', ...headers },
        body: JSON.stringify(body),
      }),
    )
  const app = make('secret')
  expect((await read(app, request, { 'x-internal-token': '' })).status).toBe(401)
  for (const header of [
    'authorization',
    'x-auth-user-id',
    'x-auth-user-role',
    'x-auth-impersonator-id',
  ])
    expect((await read(app, request, { [header]: 'untrusted' })).status).toBe(401)
  expect((await read(make(undefined))).status).toBe(503)
  expect((await read(app, { ...request, accountId: request.actor.accountId })).status).toBe(400)
  expect(calls).toBe(0)
  const response = await read(app)
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(await response.json()).toEqual({ state: 'denied', request })
  expect(calls).toBe(1)
})
