import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { FAMILY_SHOWCASE_ROSTER_V2_PATH } from '@sistemazero/core/family-membership'
import { Elysia } from 'elysia'
import { ReadFamilyShowcaseRosterV2Service } from '../../src/application/family/read-family-showcase-roster-v2.service'
import { familyShowcaseRosterV2Routes } from '../../src/interfaces/http/routes/family-showcase-roster-v2.routes'

const service = new ReadFamilyShowcaseRosterV2Service({
  async read() {
    throw new Error('Não deve chegar ao reader.')
  },
})
function app() {
  return new Elysia()
    .onError({ as: 'global' }, ({ code, set }) => {
      set.status = code === 'NOT_FOUND' ? 404 : 401
      return { error: 'negado' }
    })
    .use(familyShowcaseRosterV2Routes({ service, internalToken: 'synthetic' }))
    .get('/readyz', () => ({ ready: true }))
}
test('hook V2 escopado não protege healthcheck nem aliases', async () => {
  const instance = app()
  expect((await instance.handle(new Request('http://auth.test/readyz'))).status).toBe(200)
  expect(
    (
      await instance.handle(
        new Request('http://auth.test/auth/internal/family-showcase-roster/v2/alias'),
      )
    ).status,
  ).toBe(404)
})
test('no-store antes do parse e nega humanos, consumer errado, query ou configuração ausente', async () => {
  const cases: Record<string, string>[] = [
    {},
    { 'x-internal-token': 'synthetic', 'x-consumer-id': 'members' },
    { 'x-internal-token': 'synthetic', 'x-consumer-id': 'hub', authorization: 'Bearer teste' },
    { 'x-internal-token': 'synthetic', 'x-consumer-id': 'hub', cookie: 'sessao=teste' },
    { 'x-internal-token': 'synthetic', 'x-consumer-id': 'hub', 'x-auth-user-id': 'teste' },
  ]
  for (const extra of cases) {
    const response = await app().handle(
      new Request(`http://auth.test${FAMILY_SHOWCASE_ROSTER_V2_PATH}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...extra },
        body: '{',
      }),
    )
    expect(response.status).toBe(401)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  }
  const response = await app().handle(
    new Request(`http://auth.test${FAMILY_SHOWCASE_ROSTER_V2_PATH}?x=1`, {
      method: 'POST',
      headers: { 'x-internal-token': 'synthetic', 'x-consumer-id': 'hub' },
    }),
  )
  expect(response.status).toBe(401)
})

test('configuração parcial não oferece a fonte, sem bloquear readyz', async () => {
  const instance = new Elysia()
    .onError({ as: 'global' }, ({ set }) => {
      set.status = 401
      return { error: 'negado' }
    })
    .use(familyShowcaseRosterV2Routes({ service, internalToken: undefined }))
    .get('/readyz', () => ({ ready: true }))
  expect((await instance.handle(new Request('http://auth.test/readyz'))).status).toBe(200)
  const denied = await instance.handle(
    new Request(`http://auth.test${FAMILY_SHOWCASE_ROSTER_V2_PATH}`, {
      method: 'POST',
      headers: { 'x-consumer-id': 'hub', 'x-internal-token': 'synthetic' },
    }),
  )
  expect(denied.status).toBe(401)
  expect(denied.headers.get('cache-control')).toBe('private, no-store')
})

test('aliases codificados não alcançam o reader sem autenticação', async () => {
  let calls = 0
  const reader = new ReadFamilyShowcaseRosterV2Service({
    async read() {
      calls++
      throw new Error('Reader indevido.')
    },
  })
  const instance = new Elysia()
    .onError({ as: 'global' }, ({ code, set }) => {
      set.status = code === 'NOT_FOUND' ? 404 : 401
      return { error: 'negado' }
    })
    .use(familyShowcaseRosterV2Routes({ service: reader, internalToken: 'synthetic' }))
  const at = new Date(),
    body = {
      purpose: 'family_showcase_roster_v2',
      operationId: randomUUID(),
      actor: { userId: randomUUID(), sessionId: randomUUID() },
      window: {
        checkedAt: at.toISOString(),
        validUntil: new Date(at.getTime() + 2000).toISOString(),
        sessionExpiresAt: '2099-01-01T00:00:00.000Z',
      },
    }
  for (const suffix of ['v2/', '%76%32', 'v2%2f']) {
    const response = await instance.handle(
      new Request(`http://auth.test/auth/internal/family-showcase-roster/${suffix}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }),
    )
    expect([401, 404].includes(response.status)).toBe(true)
  }
  expect(calls).toBe(0)
})
