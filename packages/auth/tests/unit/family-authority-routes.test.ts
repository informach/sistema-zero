import { expect, test } from 'bun:test'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { familyAuthorityRoutes } from '../../src/interfaces/http/routes/family-authority.routes'

const token = 'family-authority-internal-token'
const actor = {
  userId: '11111111-1111-4111-8111-111111111111',
  sessionId: '22222222-2222-4222-8222-222222222222',
}
const familyId = '33333333-3333-4333-8333-333333333333'
const now = new Date('2026-12-01T12:00:00Z')

function app(configured = true) {
  const internalToken = configured ? token : undefined
  const seen: unknown[] = []
  const logger = createLogger({ level: 'error' })
  const server = new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const result = buildErrorResponse({ code, error, logger })
      set.status = result.status
      return result.body
    })
    .use(
      familyAuthorityRoutes({
        authority: {
          async authorize(request, at) {
            seen.push(request)
            return {
              ...request,
              allowed: true,
              familyVersion: 2,
              checkedAt: at.toISOString(),
              validUntil: new Date(at.getTime() + 2_000).toISOString(),
            }
          },
        },
        clock: () => now,
        internalToken,
      }),
    )
  return { server, seen }
}
const post = (
  server: { handle(request: Request): Promise<Response> },
  headers: Record<string, string>,
  body: unknown,
) =>
  server.handle(
    new Request('http://auth.test/auth/internal/family-authority', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    }),
  )

test('D2 S2S: token obrigatório, sem headers de usuário e corpo estrito', async () => {
  const body = { actor, familyId, permission: 'manage_family' }
  const ok = app()
  const response = await post(ok.server, { 'x-internal-token': token }, body)
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(await response.json()).toMatchObject({ allowed: true, familyVersion: 2, familyId })
  expect(ok.seen).toEqual([body])

  expect((await post(app().server, {}, body)).status).toBe(401)
  expect((await post(app(false).server, { 'x-internal-token': token }, body)).status).toBe(401)
  const forged = app()
  expect(
    (await post(forged.server, { 'x-internal-token': token, 'x-auth-user-id': actor.userId }, body))
      .status,
  ).toBe(401)
  expect(forged.seen).toEqual([])
  const strict = app()
  expect(
    (await post(strict.server, { 'x-internal-token': token }, { ...body, extra: true })).status,
  ).toBe(400)
  expect(
    (await post(strict.server, { 'x-internal-token': token }, { ...body, permission: 'admin' }))
      .status,
  ).toBe(400)
  expect(strict.seen).toEqual([])
})
