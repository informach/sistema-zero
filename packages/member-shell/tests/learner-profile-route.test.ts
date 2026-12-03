import { expect, mock, test } from 'bun:test'
import type { EditLearnerProfileDetailsCommand } from '@sistemazero/core/family-identity'
import type { SessionUser } from '../src/lib/types'

mock.module('server-only', () => ({}))
const { createLearnerProfileRoutes } = await import('../src/routes/learner-profile')
const { SessionUnavailableError } = await import('../src/server/session')

const profileId = '11111111-1111-4111-8111-111111111111',
  sessionId = '22222222-2222-4222-8222-222222222222',
  otherId = '33333333-3333-4333-8333-333333333333'
const student: SessionUser = {
  id: profileId,
  email: '',
  firstName: '',
  lastName: '',
  role: 'customer',
  status: 'active',
  activeProfile: { accountId: otherId, name: 'Fada Azul' },
  kids: { kind: 'student', sessionId, deviceId: otherId, grantId: crypto.randomUUID() },
}
const details = {
  profileId,
  detailsVersion: 7,
  authorizationVersion: 3,
  label: 'Fada Azul',
  publicNickname: 'Fada Azul',
  whatsapp: null,
  identityConfirmed: true,
}
const command: EditLearnerProfileDetailsCommand = {
  requestId: crypto.randomUUID(),
  expectedDetailsVersion: 7,
  expectedAuthorizationVersion: 3,
  changes: { publicNickname: 'Raio Verde' },
}
const receipt = { requestId: command.requestId, profileId, detailsVersion: 8 }

test('introspecção indisponível retorna 503 retomável sem transporte nem refresh', async () => {
  let calls = 0
  const routes = createLearnerProfileRoutes(
    {
      audience: 'kids',
      getSession: async () => {
        throw new SessionUnavailableError()
      },
    },
    async () => {
      calls++
      throw new Error('Não deve encaminhar')
    },
    {
      refreshSession: async () => {
        calls++
        return { state: 'unavailable' }
      },
    },
  )
  for (const result of [await routes.GET(request()), await routes.PATCH(request(command))]) {
    expect(result.status).toBe(503)
    expect(await result.json()).toMatchObject({ error: { code: 'SERVICE_UNAVAILABLE' } })
  }
  expect(calls).toBe(0)
})
type Gateway = Parameters<typeof createLearnerProfileRoutes>[1]
function fixture(
  options: {
    user?: SessionUser | null
    body?: unknown
    status?: number
    audience?: 'kids' | 'adult'
  } = {},
) {
  const calls: { path: string; options: Parameters<Gateway>[1] }[] = []
  let refreshes = 0
  const routes = createLearnerProfileRoutes(
    {
      audience: options.audience ?? 'kids',
      getSession: async () => (options.user === undefined ? student : options.user),
    },
    async (path, input) => {
      calls.push({ path, options: input })
      return {
        status: options.status ?? 200,
        body: options.body ?? (input.method === 'PATCH' ? receipt : details),
      }
    },
    {
      refreshSession: async (input) => {
        expect(input).toEqual({ afterMutation: true })
        refreshes++
        return { state: 'unavailable' }
      },
    },
  )
  return { routes, calls, refreshes: () => refreshes }
}
function request(body?: unknown, headers: Record<string, string> = {}, query = '') {
  return new Request(`https://kids.test/api/study/profile${query}`, {
    method: body === undefined ? 'GET' : 'PATCH',
    headers: {
      'x-sz-session': sessionId,
      'content-type': 'application/json',
      origin: 'https://kids.test',
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
}

test('somente aluno ativo Kids com prova do documento alcança a borda', async () => {
  for (const user of [
    null,
    { ...student, kids: undefined },
    { ...student, activeProfile: undefined },
    { ...student, status: 'blocked' },
    { ...student, kids: { kind: 'parent' as const, sessionId, authenticatedAt: 1 } },
    { ...student, act: { sub: otherId, mode: 'readonly' as const } },
    { ...student, act: { sub: otherId, mode: 'write' as const } },
  ]) {
    const f = fixture({ user })
    for (const response of [await f.routes.GET(request()), await f.routes.PATCH(request(command))])
      expect(response.status).toBe(user === null ? 401 : 403)
    expect(f.calls).toHaveLength(0)
  }
  expect((await fixture({ audience: 'adult' }).routes.GET(request())).status).toBe(404)
})

test('SID antigo, ausente ou inválido e seletor no query são recusados antes do transporte', async () => {
  const f = fixture()
  for (const sid of ['', 'invalid', otherId]) {
    expect((await f.routes.GET(request(undefined, { 'x-sz-session': sid }))).status).toBe(409)
    expect((await f.routes.PATCH(request(command, { 'x-sz-session': sid }))).status).toBe(409)
  }
  expect((await f.routes.GET(request(undefined, {}, `?profileId=${otherId}`))).status).toBe(400)
  expect(f.calls).toHaveLength(0)
})

test('GET mínimo correlaciona o próprio perfil e não expõe dados parentais extras', async () => {
  const f = fixture(),
    input = request(),
    result = await f.routes.GET(input)
  expect(await result.json()).toEqual(details)
  expect(result.headers.get('cache-control')).toBe('private, no-store')
  expect(f.calls).toEqual([
    { path: '/auth/kids/profile/details', options: { signal: input.signal } },
  ])
  for (const body of [
    { ...details, profileId: otherId },
    { ...details, fullName: 'Dados privados' },
    {},
  ])
    expect((await fixture({ body }).routes.GET(request())).status).toBe(503)
})

test('PATCH preserva comando/versionamento, confere recibo e renova claim sem perder confirmação', async () => {
  const f = fixture(),
    result = await f.routes.PATCH(request(command))
  expect(result.status).toBe(200)
  expect(await result.json()).toEqual(receipt)
  expect(f.calls[0]?.path).toBe('/auth/kids/profile/details')
  expect(f.calls[0]?.options.body).toEqual(command)
  expect(f.refreshes()).toBe(1)
  for (const body of [
    { ...receipt, requestId: otherId },
    { ...receipt, profileId: otherId },
    { ...receipt, detailsVersion: 99 },
    { ...receipt, name: 'private' },
  ]) {
    const wrong = fixture({ body })
    expect((await wrong.routes.PATCH(request(command))).status).toBe(503)
    expect(wrong.refreshes()).toBe(0)
  }
})

test('telefone não renova claim e dados parentais/alvo arbitrário não são encaminhados', async () => {
  const f = fixture()
  expect((await f.routes.PATCH(request({ ...command, changes: { whatsapp: null } }))).status).toBe(
    200,
  )
  expect(f.refreshes()).toBe(0)
  for (const body of [
    { ...command, profileId: otherId },
    { ...command, changes: { name: 'Nome privado' } },
    { ...command, changes: { voiceInputEnabled: true } },
    { ...command, changes: {} },
    { ...command, expectedDetailsVersion: 0 },
  ])
    expect((await f.routes.PATCH(request(body))).status).toBe(400)
  expect(f.calls).toHaveLength(1)
})

test('origem cruzada, JSON inválido e excesso de bytes são recusados antes da borda', async () => {
  const f = fixture()
  expect((await f.routes.PATCH(request(command, { origin: 'https://evil.test' }))).status).toBe(403)
  expect(
    (
      await f.routes.PATCH(
        new Request('https://kids.test/api/study/profile', {
          method: 'PATCH',
          headers: { 'x-sz-session': sessionId, origin: 'https://kids.test' },
          body: '{',
        }),
      )
    ).status,
  ).toBe(400)
  expect((await f.routes.PATCH(request({ data: 'x'.repeat(5000) }))).status).toBe(413)
  expect(f.calls).toHaveLength(0)
})

test.each([
  [401, 'UNAUTHORIZED', 401],
  [403, 'STUDY_ACCESS_REQUIRED', 403],
  [409, 'PROFILE_DETAILS_VERSION_CONFLICT', 409],
  [409, 'GUARDIAN_VERSION_CONFLICT', 409],
  [409, 'PROFILE_DETAILS_REQUEST_CONFLICT', 409],
  [404, 'NOT_FOUND', 503],
  [500, 'PRIVATE_ERROR', 503],
])('recusa %s/%s conserva resultado %s sem repassar dados internos', async (status, code, expected) => {
  const f = fixture({ status, body: { error: { code, message: 'private@example.test' } } }),
    result = await f.routes.PATCH(request(command))
  expect(result.status).toBe(expected)
  expect(JSON.stringify(await result.json()).includes('private@example.test')).toBe(false)
  expect(f.refreshes()).toBe(0)
})
