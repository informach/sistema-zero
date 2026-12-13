import { expect, test } from 'bun:test'
import { randomBytes, randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import type { SessionUser } from '../src/lib/types'
import { createGuardianManagementRoutes } from '../src/routes/guardian-management'

const userId = randomUUID(),
  sessionId = randomUUID(),
  profileId = randomUUID(),
  invitationId = randomUUID(),
  token = randomBytes(32).toString('base64url')
const parent: SessionUser = {
  id: userId,
  email: 'responsavel@example.test',
  firstName: 'Ana',
  lastName: 'Teste',
  role: 'customer',
  status: 'active',
  regularSessionId: sessionId,
}
const view = {
  profileId,
  authorizationVersion: 1,
  guardians: [],
  guardiansNextCursor: null,
  invitations: [],
  invitationsNextCursor: null,
}
type Deps = Parameters<typeof createGuardianManagementRoutes>[0]
function fixture(
  user: SessionUser | null = parent,
  initialBody: unknown = view,
  initialStatus = 200,
) {
  const calls: { path: string; options: Parameters<Deps['gateway']>[1] }[] = []
  let body = initialBody,
    status = initialStatus
  const routes = createGuardianManagementRoutes({
    session: { getSession: async () => user },
    logger: createLogger({ level: 'error' }),
    gateway: async (path, options) => {
      calls.push({ path, options })
      return { status, body }
    },
  })
  return {
    routes,
    calls,
    reply: (value: unknown, code = 200) => {
      body = value
      status = code
    },
  }
}
function request(
  method = 'GET',
  body?: unknown,
  headers: Record<string, string> = {},
  path = '/api/parents/guardians',
) {
  return new Request(`https://kids.test${path}`, {
    method,
    headers: {
      'x-sz-session': sessionId,
      'content-type': 'application/json',
      origin: 'https://kids.test',
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
}
const context = () => ({ params: Promise.resolve({ id: profileId }) })
const issue = () => ({
  profileId,
  recipientEmail: ' Outra@Example.Test ',
  permissions: ['read_progress'],
  requestId: randomUUID(),
  replaces: null,
})

test('responsáveis BFF: exige sessão própria e documento atual antes de consultar', async () => {
  for (const user of [
    null,
    { ...parent, regularSessionId: undefined },
    { ...parent, act: { sub: randomUUID(), mode: 'write' as const } },
    {
      ...parent,
      kids: { kind: 'student' as const, sessionId, deviceId: randomUUID(), grantId: randomUUID() },
    },
  ]) {
    const f = fixture(user)
    expect([401, 403]).toContain((await f.routes.management.GET(request(), context())).status)
    expect(f.calls).toHaveLength(0)
  }
  const f = fixture()
  expect(
    (
      await f.routes.management.GET(
        request('GET', undefined, { 'x-sz-session': randomUUID() }),
        context(),
      )
    ).status,
  ).toBe(409)
  expect(f.calls).toHaveLength(0)
})

test('responsáveis BFF: consulta por perfil sem lista financeira e valida correlação da resposta', async () => {
  const f = fixture(),
    result = await f.routes.management.GET(request(), context())
  expect(result.status).toBe(200)
  expect(result.headers.get('cache-control')).toBe('private, no-store')
  expect(f.calls[0]?.path).toBe(`/auth/profiles/${profileId}/guardian-management`)
  f.reply({ ...view, profileId: randomUUID() })
  expect((await f.routes.management.GET(request(), context())).status).toBe(503)
  f.reply({ ...view, tokenHash: token })
  expect((await f.routes.management.GET(request(), context())).status).toBe(503)
})

test('responsáveis BFF: nega outra origem, ator no corpo e corpo grande ou JSON inválido', async () => {
  const f = fixture()
  expect(
    (await f.routes.issue.POST(request('POST', issue(), { origin: 'https://outro.test' }))).status,
  ).toBe(403)
  expect(
    (await f.routes.issue.POST(request('POST', { ...issue(), actor: { userId } }))).status,
  ).toBe(400)
  expect((await f.routes.issue.POST(request('POST', { extra: 'a'.repeat(9000) }))).status).toBe(413)
  const malformed = new Request('https://kids.test/api/parents/guardians', {
    method: 'POST',
    headers: { 'x-sz-session': sessionId, origin: 'https://kids.test' },
    body: '{',
  })
  expect((await f.routes.issue.POST(malformed)).status).toBe(400)
  expect(f.calls).toHaveLength(0)
})

test('responsáveis BFF: emissão entrega segredo só na resposta e normaliza comando sem alegar autoridade', async () => {
  const f = fixture(parent, { invitationId, version: 1, delivery: { token } }),
    command = issue(),
    result = await f.routes.issue.POST(request('POST', command))
  expect(await result.json()).toEqual({ invitationId, version: 1, delivery: { token } })
  expect(result.headers.get('cache-control')).toBe('private, no-store')
  expect(f.calls[0]?.options.body).toEqual({ ...command, recipientEmail: 'outra@example.test' })
  expect(f.calls[0]?.path).toBe('/auth/profile-guardian-invitations')
  f.reply({ invitationId, version: 1, delivery: null })
  expect(await (await f.routes.issue.POST(request('POST', command))).json()).toMatchObject({
    delivery: null,
  })
})

test('responsáveis BFF: prévia e aceite enviam token por POST e não no caminho', async () => {
  const f = fixture(parent, {
      invitationId,
      profileId,
      profileLabel: 'Lia',
      inviterLabel: 'Ana',
      permissions: ['read_progress'],
      expiresAt: '2026-12-10T12:00:00Z',
      state: 'pending',
    }),
    preview = await f.routes.preview.POST(request('POST', { token }))
  expect(preview.status).toBe(200)
  expect(f.calls[0]?.path).toBe('/auth/profile-guardian-invitations/preview')
  expect(f.calls[0]?.options.body).toEqual({ token })
  f.reply({ profileId, authorizationVersion: 1 })
  const requestId = randomUUID()
  expect((await f.routes.accept.POST(request('POST', { token, requestId }))).status).toBe(200)
  expect(f.calls[1]?.options.body).toEqual({ token, requestId })
  expect(f.calls.every((call) => !call.path.includes(token))).toBe(true)
})

test('responsáveis BFF: retirada conserva nonce e versão e o DELETE legado não alcança o serviço', async () => {
  const f = fixture(parent, { version: 2 }),
    requestId = randomUUID()
  expect(
    (
      await f.routes.withdraw.POST(request('POST', { requestId, expectedVersion: 1 }), {
        params: Promise.resolve({ id: invitationId }),
      })
    ).status,
  ).toBe(200)
  expect(f.calls[0]?.path).toBe(`/auth/profile-guardian-invitations/${invitationId}/withdraw`)
  f.reply({ authorizationVersion: 2 })
  const guardianUserId = randomUUID()
  expect(
    (
      await f.routes.revoke.DELETE(request('DELETE', { requestId, expectedVersion: 1 }), {
        params: Promise.resolve({ id: profileId, guardianUserId }),
      })
    ).status,
  ).toBe(409)
  expect(f.calls).toHaveLength(1)
})

test('responsáveis BFF: distingue reautenticação conflito e indisponibilidade sem repassar mensagem interna', async () => {
  const f = fixture(parent, { error: { code: 'PARENT_REAUTH_REQUIRED', message: token } }, 403)
  expect(
    await (await f.routes.accept.POST(request('POST', { token, requestId: randomUUID() }))).json(),
  ).toMatchObject({ error: { code: 'PARENT_REAUTH_REQUIRED' } })
  f.reply({ error: { code: 'GUARDIAN_VERSION_CONFLICT', message: token } }, 409)
  expect((await f.routes.issue.POST(request('POST', issue()))).status).toBe(409)
  f.reply({ error: { code: 'SQL_ERROR', message: token } }, 500)
  const failed = await f.routes.issue.POST(request('POST', issue()))
  expect(failed.status).toBe(503)
  expect(await failed.text()).not.toContain(token)
  f.reply({ error: { code: 'NOT_FOUND' } }, 404)
  expect((await f.routes.issue.POST(request('POST', issue()))).status).toBe(503)
})

test('responsáveis BFF: lista crianças por guarda e rejeita parâmetros desconhecidos', async () => {
  const f = fixture(parent, { profiles: [], nextCursor: null })
  expect((await f.routes.profiles.GET(request())).status).toBe(200)
  expect(f.calls[0]?.path).toBe('/auth/parents/guarded-profiles')
  expect(
    (
      await f.routes.profiles.GET(
        request('GET', undefined, {}, '/api/parents/guardians?accountId=outro'),
      )
    ).status,
  ).toBe(400)
  expect(f.calls).toHaveLength(1)
})

test('permissões BFF: aceita somente o pedido nominal e a lista proposta, sem recibo unilateral antigo', async () => {
  const guardianUserId = randomUUID(),
    requestId = randomUUID()
  const receipt = {
    changeId: requestId,
    profileId,
    kind: 'permissions',
    permissions: ['read_progress'],
    requestedByUserId: userId,
    targetUserId: guardianUserId,
    state: 'pending',
    version: 1,
    guardianAuthorizationVersion: 3,
    createdAt: '2026-12-13T00:00:00.000Z',
    expiresAt: '2026-12-20T00:00:00.000Z',
    completedAt: null,
  }
  const f = fixture(parent, receipt)
  const command = { permissions: ['read_progress'], expectedVersion: 3, requestId }
  const call = () =>
    f.routes.permissionChange.POST(request('POST', { ...command, guardianUserId }), context())
  const pending = await call()
  expect(pending.status).toBe(200)
  expect(await pending.json()).toEqual(receipt)
  expect(f.calls[0]?.path).toBe(`/auth/profiles/${profileId}/guardian-permission-changes`)
  expect(f.calls[0]?.options.method).toBe('POST')
  expect(f.calls[0]?.options.body).toEqual({ ...command, guardianUserId })
  for (const result of [
    { authorizationVersion: 4 },
    { ...receipt, profileId: randomUUID() },
    { ...receipt, targetUserId: randomUUID() },
    { ...receipt, requestedByUserId: randomUUID() },
    { ...receipt, changeId: randomUUID() },
    { ...receipt, permissions: ['manage_consents'] },
  ]) {
    f.reply(result)
    expect((await call()).status).toBe(503)
  }
})

test('permissões BFF: Auth antigo não recebe PATCH nem fallback após recusar o novo protocolo', async () => {
  const f = fixture(parent, { error: { code: 'NOT_FOUND' } }, 404)
  const guardianUserId = randomUUID()
  const response = await f.routes.permissionChange.POST(
    request('POST', {
      guardianUserId,
      permissions: ['read_progress'],
      expectedVersion: 1,
      requestId: randomUUID(),
    }),
    context(),
  )
  expect(response.status).toBe(503)
  expect(f.calls).toHaveLength(1)
  expect(f.calls[0]?.path).toBe(`/auth/profiles/${profileId}/guardian-permission-changes`)
  expect(f.calls[0]?.options.method).toBe('POST')
})

test('permissões BFF: navegador antigo não cria proposta pelo PATCH unilateral legado', async () => {
  const f = fixture(parent, { authorizationVersion: 2 })
  const response = await f.routes.revoke.PATCH(
    request('PATCH', {
      permissions: ['read_progress'],
      expectedVersion: 1,
      requestId: randomUUID(),
    }),
    { params: Promise.resolve({ id: profileId, guardianUserId: randomUUID() }) },
  )
  expect(response.status).toBe(409)
  expect(await response.json()).toMatchObject({ error: { code: 'GUARDIAN_AGREEMENT_REQUIRED' } })
  expect(f.calls).toHaveLength(0)
})
