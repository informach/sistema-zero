import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import type { SessionUser } from '../src/lib/types'
import { createGuardianReviewRoutes } from '../src/routes/guardian-review'

const actorId = randomUUID(),
  sid = randomUUID(),
  profileId = randomUUID(),
  targetId = randomUUID(),
  caseId = randomUUID()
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
  caseId,
  profileId,
  profileLabel: 'Perfil sintético',
  targetUserId: targetId,
  reason: 'dispute',
  operation: 'end_guardianship',
  state: 'pending_review',
  permissions: [],
  version: 1,
  createdAt: '2026-12-11T12:00:00.000Z',
  expiresAt: '2026-12-18T12:00:00.000Z',
  reviewedAt: null,
  completedAt: null,
  resultGuardianVersion: null,
})
type Deps = Parameters<typeof createGuardianReviewRoutes>[0]
function fixture(user: SessionUser | null = parent) {
  const calls: { path: string; options: Parameters<Deps['gateway']>[1] }[] = []
  let value: unknown = { cases: [], nextCursor: null },
    status = 200
  return {
    calls,
    reply(body: unknown, code = 200) {
      value = body
      status = code
    },
    routes: createGuardianReviewRoutes({
      session: { getSession: async () => user },
      logger: createLogger({ level: 'error' }),
      gateway: async (path, options) => {
        calls.push({ path, options })
        return { body: value, status }
      },
    }),
  }
}
const context = (id = profileId) => ({ params: Promise.resolve({ id }) })
function request(method = 'GET', body?: unknown, headers: Record<string, string> = {}, query = '') {
  return new Request(`https://familia.test/api/familia/guardian-review-cases${query}`, {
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

test('casos BFF preservam sessão documental e origem antes de encaminhar qualquer comando', async () => {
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
  ]) {
    const f = fixture(user)
    expect((await f.routes.list.GET(request())).status).toBe(user === null ? 401 : 403)
    expect(f.calls).toHaveLength(0)
  }
  const f = fixture(),
    body = {
      targetUserId: targetId,
      operation: 'end_guardianship',
      expectedGuardianVersion: 1,
      requestId: caseId,
    }
  expect(
    (
      await f.routes.dispute.POST(
        request('POST', body, { 'x-sz-session': randomUUID() }),
        context(),
      )
    ).status,
  ).toBe(409)
  expect(
    (
      await f.routes.dispute.POST(
        request('POST', body, { origin: 'https://outra.test' }),
        context(),
      )
    ).status,
  ).toBe(403)
  expect(f.calls).toHaveLength(0)
})

test('pedido de disputa encaminha só o comando e confere perfil, pessoa, operação e nonce no recibo', async () => {
  const f = fixture(),
    command = {
      targetUserId: targetId,
      operation: 'end_guardianship',
      expectedGuardianVersion: 1,
      requestId: caseId,
    }
  f.reply(pending(), 201)
  const response = await f.routes.dispute.POST(request('POST', command), context())
  expect(response.status).toBe(201)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(f.calls[0]).toMatchObject({
    path: `/auth/profiles/${profileId}/guardian-disputes`,
    options: { method: 'POST', body: command, timeoutMs: 15000 },
  })
  for (const extra of [{ approved: true }, { actorId }, { requestedBySessionId: sid }]) {
    const before = f.calls.length
    expect(
      (await f.routes.dispute.POST(request('POST', { ...command, ...extra }), context())).status,
    ).toBe(400)
    expect(f.calls).toHaveLength(before)
  }
  for (const change of [
    { caseId: randomUUID() },
    { profileId: randomUUID() },
    { targetUserId: randomUUID() },
    { operation: 'invalidate_authority' },
  ]) {
    f.reply({ ...pending(), ...change }, 201)
    expect((await f.routes.dispute.POST(request('POST', command), context())).status).toBe(503)
  }
})

test('recuperação nunca escolhe outra pessoa e mantém o nonce na repetição após falha', async () => {
  const f = fixture(),
    command = { expectedGuardianVersion: 2, requestId: caseId }
  const receipt = {
    ...pending(),
    targetUserId: actorId,
    reason: 'recovery',
    operation: 'recognize_guardianship',
    permissions: ['read_progress'],
  }
  expect(
    (
      await f.routes.recover.POST(
        request('POST', { ...command, targetUserId: targetId }),
        context(),
      )
    ).status,
  ).toBe(400)
  expect(f.calls).toHaveLength(0)
  f.reply({ error: { code: 'FAMILY_AUTHORITY_UNAVAILABLE' } }, 503)
  expect((await f.routes.recover.POST(request('POST', command), context())).status).toBe(503)
  f.reply(receipt, 201)
  expect((await f.routes.recover.POST(request('POST', command), context())).status).toBe(201)
  expect(f.calls.map((call) => call.options.body)).toEqual([command, command])
  f.reply({ ...receipt, targetUserId: targetId }, 201)
  expect((await f.routes.recover.POST(request('POST', command), context())).status).toBe(503)
})

test('caixa própria e leitura recusam ambiguidade, escopo trocado e aceite destinado a outra conta', async () => {
  const f = fixture()
  for (const query of ['?actorId=x', '?limit=1&limit=2', '?limit=0x10', '?profileId=invalido'])
    expect((await f.routes.list.GET(request('GET', undefined, {}, query))).status).toBe(400)
  expect(f.calls).toHaveLength(0)
  const own = { receipt: pending(), canAccept: false }
  f.reply({ cases: [own], nextCursor: null })
  expect((await f.routes.list.GET(request())).status).toBe(200)
  f.reply({ cases: [own], nextCursor: randomUUID() })
  expect((await f.routes.list.GET(request())).status).toBe(503)
  f.reply({
    cases: [{ ...own, receipt: { ...pending(), profileId: randomUUID() } }],
    nextCursor: null,
  })
  expect(
    (await f.routes.list.GET(request('GET', undefined, {}, `?profileId=${profileId}`))).status,
  ).toBe(503)
  f.reply({ ...own, receipt: { ...pending(), caseId: randomUUID() } })
  expect((await f.routes.own.GET(request(), context(caseId))).status).toBe(503)
  f.reply({
    receipt: {
      ...pending(),
      operation: 'recognize_guardianship',
      reason: 'recovery',
      permissions: ['read_progress'],
      state: 'awaiting_acceptance',
      reviewedAt: '2026-12-11T12:01:00.000Z',
      version: 2,
    },
    canAccept: true,
  })
  expect((await f.routes.own.GET(request(), context(caseId))).status).toBe(503)
})

test('aceite encaminha versão e nonce próprios, recusa destinatário ou resultado diferentes e preserva reautenticação', async () => {
  const f = fixture(),
    command = { expectedVersion: 2, requestId: randomUUID() }
  const approved = {
    ...pending(),
    operation: 'recognize_guardianship',
    reason: 'recovery',
    targetUserId: actorId,
    permissions: ['read_progress'],
    state: 'approved',
    version: 3,
    reviewedAt: '2026-12-11T12:01:00.000Z',
    completedAt: '2026-12-11T12:02:00.000Z',
    resultGuardianVersion: 1,
  }
  f.reply(approved)
  expect((await f.routes.accept.POST(request('POST', command), context(caseId))).status).toBe(200)
  expect(f.calls[0]).toMatchObject({
    path: `/auth/guardian-review-cases/${caseId}/accept`,
    options: { body: command },
  })
  for (const change of [{ targetUserId: targetId }, { caseId: randomUUID() }, { version: 5 }]) {
    f.reply({ ...approved, ...change })
    expect((await f.routes.accept.POST(request('POST', command), context(caseId))).status).toBe(503)
  }
  f.reply({ error: { code: 'PARENT_REAUTH_REQUIRED', message: 'texto interno' } }, 403)
  const response = await f.routes.accept.POST(request('POST', command), context(caseId))
  expect(response.status).toBe(403)
  expect(await response.text()).not.toContain('texto interno')
})
