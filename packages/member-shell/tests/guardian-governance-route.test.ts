import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import type { SessionUser } from '../src/lib/types'
import { createGuardianGovernanceRoutes } from '../src/routes/guardian-governance'

const actorId = randomUUID(),
  sid = randomUUID(),
  profileId = randomUUID(),
  targetId = randomUUID(),
  changeId = randomUUID()
const parent: SessionUser = {
  id: actorId,
  regularSessionId: sid,
  email: 'teste@example.test',
  firstName: 'Ana',
  lastName: 'Teste',
  role: 'customer',
  status: 'active',
}
const pending = () => ({
  changeId,
  profileId,
  kind: 'removal',
  requestedByUserId: actorId,
  targetUserId: targetId,
  state: 'pending',
  version: 1,
  guardianAuthorizationVersion: 1,
  createdAt: '2026-12-11T12:00:00.000Z',
  expiresAt: '2026-12-18T12:00:00.000Z',
  completedAt: null,
})
type Deps = Parameters<typeof createGuardianGovernanceRoutes>[0]
function fixture(user: SessionUser | null = parent) {
  const calls: { path: string; options: Parameters<Deps['gateway']>[1] }[] = []
  let body: unknown = {
      profileId,
      canLeave: true,
      changes: [],
      page: { limit: 25, nextCursor: null },
    },
    status = 200
  return {
    calls,
    reply(value: unknown, code = 200) {
      body = value
      status = code
    },
    routes: createGuardianGovernanceRoutes({
      session: { getSession: async () => user },
      logger: createLogger({ level: 'error' }),
      gateway: async (path, options) => {
        calls.push({ path, options })
        return { body, status }
      },
    }),
  }
}
const context = (id = profileId) => ({ params: Promise.resolve({ id }) })
function request(
  method = 'GET',
  body?: unknown,
  headers: Record<string, string> = {},
  suffix = '',
) {
  return new Request(`https://familia.test/api/familia/test${suffix}`, {
    method,
    headers: {
      'content-type': 'application/json',
      'x-sz-session': sid,
      origin: 'https://familia.test',
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
}

test('governança BFF: sessão própria, mesmo documento e origem antecedem qualquer chamada', async () => {
  for (const user of [
    null,
    { ...parent, regularSessionId: undefined },
    { ...parent, act: { sub: targetId, mode: 'write' as const } },
    {
      ...parent,
      kids: {
        kind: 'student' as const,
        sessionId: sid,
        deviceId: randomUUID(),
        grantId: randomUUID(),
      },
    },
    { ...parent, activeProfile: { accountId: actorId, name: 'Teste' } },
  ]) {
    const f = fixture(user)
    expect([401, 403]).toContain((await f.routes.view.GET(request(), context())).status)
    expect(f.calls).toHaveLength(0)
  }
  const f = fixture()
  expect(
    (
      await f.routes.view.GET(
        request('GET', undefined, { 'x-sz-session': randomUUID() }),
        context(),
      )
    ).status,
  ).toBe(409)
  expect(
    (
      await f.routes.leave.POST(
        request(
          'POST',
          { expectedGuardianVersion: 1, requestId: changeId },
          { origin: 'https://outra.test' },
        ),
        context(),
      )
    ).status,
  ).toBe(403)
  expect(f.calls).toHaveLength(0)
})

test('governança BFF: leitura fica presa ao perfil e à paginação reconhecida', async () => {
  const f = fixture()
  expect((await f.routes.view.GET(request(), context())).status).toBe(200)
  expect(f.calls[0]?.options.query).toEqual({ after: null, limit: 25 })
  expect(
    (await f.routes.view.GET(request('GET', undefined, {}, `?actorId=${actorId}`), context()))
      .status,
  ).toBe(400)
  f.reply({
    profileId: randomUUID(),
    canLeave: true,
    changes: [],
    page: { limit: 25, nextCursor: null },
  })
  expect((await f.routes.view.GET(request(), context())).status).toBe(503)
})

test('governança BFF: pedido não aceita assinaturas e confere pessoa, alvo e nonce do recibo', async () => {
  const f = fixture(),
    command = { targetUserId: targetId, expectedGuardianVersion: 1, requestId: changeId }
  for (const extra of [
    { actor: parent },
    { approvedBy: targetId },
    { profileId },
    { sessionId: sid },
  ])
    expect(
      (await f.routes.request.POST(request('POST', { ...command, ...extra }), context())).status,
    ).toBe(400)
  expect(f.calls).toHaveLength(0)
  for (const changed of [
    { profileId: randomUUID() },
    { targetUserId: actorId },
    { requestedByUserId: targetId },
    { changeId: randomUUID() },
  ]) {
    f.reply({ ...pending(), ...changed }, 201)
    expect((await f.routes.request.POST(request('POST', command), context())).status).toBe(503)
  }
  f.reply(pending(), 201)
  const response = await f.routes.request.POST(request('POST', command), context())
  expect(response.status).toBe(201)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(f.calls.at(-1)?.path).toBe(`/auth/profiles/${profileId}/guardian-removals`)
  expect(f.calls.at(-1)?.options.body).toEqual(command)
})

test('governança BFF: resposta e saída não devolvem recibos de outra pessoa ou decisão', async () => {
  const f = fixture(),
    command = { expectedVersion: 1, decision: 'approve', requestId: randomUUID() }
  const completed = {
    ...pending(),
    requestedByUserId: targetId,
    targetUserId: actorId,
    state: 'approved',
    version: 2,
    guardianAuthorizationVersion: 2,
    completedAt: '2026-12-11T12:01:00.000Z',
  }
  for (const changed of [
    { targetUserId: randomUUID() },
    { changeId: randomUUID() },
    { state: 'declined' },
  ]) {
    f.reply({ ...completed, ...changed })
    expect((await f.routes.respond.POST(request('POST', command), context(changeId))).status).toBe(
      503,
    )
  }
  f.reply(completed)
  expect((await f.routes.respond.POST(request('POST', command), context(changeId))).status).toBe(
    200,
  )
  f.reply({ ...completed, state: 'declined', guardianAuthorizationVersion: 1 })
  expect(
    (
      await f.routes.respond.POST(
        request('POST', { ...command, decision: 'decline' }),
        context(changeId),
      )
    ).status,
  ).toBe(200)
  const leave = { expectedGuardianVersion: 1, requestId: changeId }
  expect(
    (await f.routes.leave.POST(request('POST', { ...leave, targetUserId: targetId }), context()))
      .status,
  ).toBe(400)
  f.reply(completed)
  expect((await f.routes.leave.POST(request('POST', leave), context())).status).toBe(503)
  f.reply({
    ...completed,
    kind: 'self_leave',
    requestedByUserId: actorId,
    targetUserId: actorId,
    expiresAt: null,
  })
  expect((await f.routes.leave.POST(request('POST', leave), context())).status).toBe(200)
})

test('governança BFF: retirada confere autor e sanitiza conflito e indisponibilidade', async () => {
  const f = fixture(),
    command = { expectedVersion: 1, requestId: randomUUID() }
  f.reply({ ...pending(), state: 'withdrawn', version: 2, completedAt: '2026-12-11T12:01:00.000Z' })
  expect((await f.routes.withdraw.POST(request('POST', command), context(changeId))).status).toBe(
    200,
  )
  f.reply({
    ...pending(),
    requestedByUserId: targetId,
    targetUserId: actorId,
    state: 'withdrawn',
    version: 2,
    completedAt: '2026-12-11T12:01:00.000Z',
  })
  expect((await f.routes.withdraw.POST(request('POST', command), context(changeId))).status).toBe(
    503,
  )
  f.reply({ error: { code: 'GUARDIAN_VERSION_CONFLICT', message: 'mensagem interna' } }, 409)
  const conflict = await f.routes.withdraw.POST(request('POST', command), context(changeId))
  expect(conflict.status).toBe(409)
  expect(await conflict.text()).not.toContain('mensagem interna')
})

test('governança BFF: confirmar permissões conserva o tipo e a lista do recibo', async () => {
  const f = fixture()
  const completed = {
    ...pending(),
    kind: 'permissions',
    permissions: ['read_progress'],
    requestedByUserId: targetId,
    targetUserId: actorId,
    state: 'approved',
    completedAt: '2026-12-11T12:01:00.000Z',
    version: 2,
    guardianAuthorizationVersion: 2,
  }
  f.reply(completed)
  const response = await f.routes.respond.POST(
    request('POST', {
      expectedVersion: 1,
      decision: 'approve',
      requestId: randomUUID(),
    }),
    context(changeId),
  )
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual(completed)
})

test('governança BFF: falta de prova para ampliar permissões informa a revisão protegida sem dados internos', async () => {
  const f = fixture()
  f.reply(
    { error: { code: 'GUARDIAN_SCOPE_REVIEW_REQUIRED', message: 'Detalhe interno privado' } },
    409,
  )
  const response = await f.routes.respond.POST(
    request('POST', {
      expectedVersion: 1,
      decision: 'approve',
      requestId: randomUUID(),
    }),
    context(changeId),
  )
  expect(response.status).toBe(409)
  const text = await response.text()
  expect(text).toContain('GUARDIAN_SCOPE_REVIEW_REQUIRED')
  expect(text).not.toContain('Detalhe interno privado')
})
