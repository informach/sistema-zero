import { expect, test } from 'bun:test'
import { createLogger } from '@sistemazero/core/logging'
import { REGULAR_SESSION_HEADER, SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import { buildErrorResponse } from '../src/interfaces/http/error-handler'
import { adminLearningHistoryRoutes } from '../src/interfaces/http/routes/admin-learning-history.routes'

const id = '11111111-1111-4111-8111-111111111111'
const sid = '22222222-2222-4222-8222-222222222222'
const headers = {
  'x-internal-token': 'native-history-internal',
  'x-auth-user-id': id,
  'x-auth-user-role': 'admin',
  'x-auth-user-status': 'active',
  [REGULAR_SESSION_HEADER]: sid,
  [SESSION_EXPIRATION_HEADER]: '2027-01-10T16:00:00.000Z',
}
test('a borda exige namespace, sessão própria, token e cursor completo antes de chamar o serviço', async () => {
  const calls: unknown[] = []
  // Dublê apenas do serviço; a prova Auth+Members real é separada.
  const result = {
    subject: { kind: 'adult_account' as const, accountId: id },
    ratings: [],
    nextCursor: null,
    legacyState: 'known' as const,
  }
  const app = new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const mapped = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
      set.status = mapped.status
      return mapped.body
    })
    .use(
      adminLearningHistoryRoutes({
        internalToken: headers['x-internal-token'],
        service: {
          ratings: async (request, filter) => {
            calls.push({ request, filter })
            return result
          },
          certificates: async () => ({ ...result, certificates: [] }),
        },
      }),
    )
  const read = (kind: string, query = '', changes: Record<string, string> = {}) =>
    app.handle(
      new Request(`http://members.test/members/admin/learners/${kind}/${id}/ratings${query}`, {
        headers: { ...headers, ...changes },
      }),
    )
  for (const kind of ['account', 'kids']) expect((await read(kind)).status).toBe(400)
  expect((await read('adult_account', `?afterId=${sid}`)).status).toBe(400)
  expect((await read('adult_account', '', { 'x-internal-token': '' })).status).toBe(401)
  expect((await read('adult_account', '', { [REGULAR_SESSION_HEADER]: '' })).status).toBe(401)
  expect((await read('adult_account', '', { [SESSION_EXPIRATION_HEADER]: '' })).status).toBe(401)
  for (const forbidden of [
    'x-auth-account-id',
    'x-auth-kids-context',
    'x-auth-impersonator-id',
    'x-auth-desktop-device-id',
  ])
    expect((await read('adult_account', '', { [forbidden]: id })).status).toBe(403)
  expect(calls.length).toBe(0)
  const response = await read(
    'adult_account',
    `?audience=kids&learner=parents&afterAt=2026-12-02T12%3A00%3A00.123456Z&afterId=${sid}`,
  )
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(calls).toEqual([
    {
      request: {
        actor: { userId: id, sessionId: sid, jwtExpiresAt: headers[SESSION_EXPIRATION_HEADER] },
        operationId: expect.any(String),
        subject: { kind: 'adult_account', accountId: id },
      },
      filter: {
        audience: 'kids',
        learner: 'parents',
        after: { at: '2026-12-02T12:00:00.123456Z', id: sid },
      },
    },
  ])
})
