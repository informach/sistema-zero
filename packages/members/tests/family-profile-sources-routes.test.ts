import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { buildErrorResponse } from '../src/interfaces/http/error-handler'
import { familyProfileSourcesRoutes } from '../src/interfaces/http/routes/family-profile-sources.routes'

const familyId = randomUUID(),
  userId = randomUUID(),
  sessionId = randomUUID()
const token = 'fontes-private-token'
const cursor = `purchase:${randomUUID()}`
const headers: Record<string, string> = {
  'x-internal-token': token,
  'x-auth-user-id': userId,
  'x-auth-user-status': 'active',
  'x-auth-kids-context': 'parent',
  'x-auth-kids-session-id': sessionId,
}

function app(internalToken: string | undefined = token) {
  const calls: unknown[] = []
  const server = new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const result = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
      set.status = result.status
      return result.body
    })
    .use(
      familyProfileSourcesRoutes({
        internalToken,
        service: {
          async list(actor, id, query) {
            calls.push({ actor, familyId: id, query })
            return {
              familyId: id,
              sources: [],
              page: { limit: query?.limit ?? 50, nextCursor: null },
            }
          },
        },
      }),
    )
  return { server, calls }
}
const get = (server: ReturnType<typeof app>['server'], query = '', requestHeaders = headers) =>
  server.handle(
    new Request(
      `http://members.test/members/parents/families/${familyId}/profile-sources${query}`,
      { headers: requestHeaders },
    ),
  )

test('fontes: rota privada transmite cursor/limite e ator da sessão própria, sem cache', async () => {
  const target = app()
  const response = await get(target.server, `?limit=1&cursor=${encodeURIComponent(cursor)}`)
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(target.calls).toEqual([
    { actor: { userId, sessionId }, familyId, query: { limit: 1, cursor } },
  ])
  expect(await response.json()).toEqual({
    familyId,
    sources: [],
    page: { limit: 1, nextCursor: null },
  })
})

test('fontes: query inválida, token ausente e contexto alheio não chegam à porta', async () => {
  for (const query of ['?limit=0', '?limit=101', '?cursor=invalid', '?limit=1&extra=1']) {
    const target = app()
    expect((await get(target.server, query)).status).toBe(400)
    expect(target.calls).toHaveLength(0)
  }
  const missing = app('')
  const denied = await get(missing.server)
  expect(denied.status).toBe(401)
  expect(denied.headers.get('cache-control')).toBe('private, no-store')
  expect(missing.calls).toHaveLength(0)
  for (const changed of [
    { ...headers, 'x-internal-token': 'invalid' },
    { ...headers, 'x-auth-kids-context': 'student' },
    { ...headers, 'x-auth-account-id': randomUUID() },
    { ...headers, 'x-auth-impersonator-id': randomUUID() },
  ]) {
    const target = app()
    expect((await get(target.server, '', changed)).status).toBeGreaterThanOrEqual(400)
    expect(target.calls).toHaveLength(0)
  }
})
