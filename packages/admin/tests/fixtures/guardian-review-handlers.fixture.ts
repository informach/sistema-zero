import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import type { SessionUser } from '../../src/lib/types'
import { createGuardianReviewAdminHandlers } from '../../src/server/guardian-review-handlers'

const actorId = randomUUID(),
  sid = randomUUID(),
  profileId = randomUUID(),
  targetUserId = randomUUID(),
  caseId = randomUUID()
const admin: SessionUser = {
  id: actorId,
  regularSessionId: sid,
  email: 'equipe@example.test',
  firstName: 'Equipe',
  lastName: 'Teste',
  role: 'admin',
  status: 'active',
}
const pending = () => ({
  caseId,
  profileId,
  profileLabel: 'Perfil sintético',
  targetUserId,
  reason: 'recovery',
  operation: 'recognize_guardianship',
  state: 'pending_review',
  permissions: ['read_progress'],
  version: 1,
  createdAt: '2026-12-11T12:00:00.000Z',
  expiresAt: '2026-12-18T12:00:00.000Z',
  reviewedAt: null,
  completedAt: null,
  resultGuardianVersion: null,
})
const prepare = () => ({
  profileId,
  targetUserId,
  reason: 'recovery',
  operation: 'recognize_guardianship',
  expectedGuardianVersion: null,
  permissions: ['read_progress'],
  requestId: caseId,
})
const decision = () => ({
  expectedVersion: 1,
  inspectionHash: 'a'.repeat(64),
  decision: 'approve',
  reviewConfirmed: true,
  requestId: randomUUID(),
})
type Dependencies = Parameters<typeof createGuardianReviewAdminHandlers>[0]
function fixture(session: SessionUser | Response = admin) {
  const calls: { path: string; options: Parameters<Dependencies['gateway']>[1] }[] = []
  let body: unknown = { cases: [], nextCursor: null },
    status = 200
  return {
    calls,
    reply(value: unknown, code = 200) {
      body = value
      status = code
    },
    handlers: createGuardianReviewAdminHandlers({
      session: async () => session,
      logger: createLogger({ level: 'error' }),
      gateway: async (path, options) => {
        calls.push({ path, options })
        return { status, body }
      },
    }),
  }
}
function request(method = 'GET', body?: unknown, headers: Record<string, string> = {}, query = '') {
  return new Request(`https://admin.test/api/guardian-review-cases${query}`, {
    method,
    headers: {
      origin: 'https://admin.test',
      'x-sz-session': sid,
      'content-type': 'application/json',
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
}
const context = (id: string = caseId) => ({ params: Promise.resolve({ id }) })

test('busca e prévia conferem argumentos e escopo antes de mostrar dados nominais', async () => {
  const f = fixture()
  for (const query of [
    '?kind=profile&q=',
    '?kind=profile&q=Pessoa&role=admin',
    '?kind=profile&q=Pessoa&q=Outro',
    '?kind=person&q=Pessoa&limit=26',
  ])
    expect((await f.handlers.lookup(request('GET', undefined, {}, query))).status).toBe(400)
  expect(f.calls).toHaveLength(0)
  f.reply({
    kind: 'profile',
    q: 'Pessoa',
    items: [{ id: profileId, label: 'Perfil sintético', hint: 'Nascimento a regularizar' }],
    nextCursor: null,
  })
  expect(
    (await f.handlers.lookup(request('GET', undefined, {}, '?kind=profile&q=Pessoa'))).status,
  ).toBe(200)
  f.reply({ kind: 'person', q: 'Pessoa', items: [], nextCursor: null })
  expect(
    (await f.handlers.lookup(request('GET', undefined, {}, '?kind=profile&q=Pessoa'))).status,
  ).toBe(503)
  const query = `?profileId=${profileId}&targetUserId=${targetUserId}`,
    view = {
      profileId,
      targetUserId,
      profileLabel: 'Perfil sintético',
      targetLabel: 'Pessoa sintética',
      birthDate: '2015-01-01',
      parentalStage: 'minor',
      expectedGuardianVersion: null,
      targetActive: true,
      currentGuardian: false,
      hasConfirmedAuthority: false,
      permissions: [],
    }
  f.reply(view)
  expect((await f.handlers.preview(request('GET', undefined, {}, query))).status).toBe(200)
  for (const change of [{ profileId: randomUUID() }, { targetUserId: randomUUID() }]) {
    f.reply({ ...view, ...change })
    expect((await f.handlers.preview(request('GET', undefined, {}, query))).status).toBe(503)
  }
  const before = f.calls.length
  expect(
    (await f.handlers.preview(request('GET', undefined, {}, `${query}&expectedGuardianVersion=1`)))
      .status,
  ).toBe(400)
  expect(
    (await f.handlers.preview(request('GET', undefined, { 'x-sz-session': randomUUID() }, query)))
      .status,
  ).toBe(409)
  expect(f.calls).toHaveLength(before)
})

test('equipe precisa de papel atual, conta ativa e SID próprio do documento antes de encaminhar', async () => {
  for (const session of [
    Response.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 }),
    { ...admin, regularSessionId: undefined },
    { ...admin, role: 'staff' },
    { ...admin, status: 'suspended' },
    { ...admin, id: 'inválido' },
  ]) {
    const f = fixture(session),
      result = await f.handlers.list(request())
    expect(result.status).toBe(session instanceof Response ? 401 : 403)
    expect(result.headers.get('cache-control')).toBe('private, no-store')
    expect(f.calls).toHaveLength(0)
  }
  const f = fixture()
  expect((await f.handlers.list(request('GET', undefined, { 'x-sz-session': '' }))).status).toBe(
    409,
  )
  expect(
    (await f.handlers.prepare(request('POST', prepare(), { 'x-sz-session': randomUUID() }))).status,
  ).toBe(409)
  expect(
    (await f.handlers.prepare(request('POST', prepare(), { origin: 'https://outra.test' }))).status,
  ).toBe(403)
  expect(f.calls).toHaveLength(0)
})

test('fila valida paginação e impede recibos destinados ao aceite pessoal de aparecerem como fila', async () => {
  const f = fixture()
  for (const query of ['?limit=26', '?limit=1&limit=2', '?after=incorreto', '?profileId=privado'])
    expect((await f.handlers.list(request('GET', undefined, {}, query))).status).toBe(400)
  expect(f.calls).toHaveLength(0)
  expect((await f.handlers.list(request())).status).toBe(200)
  expect(f.calls[0]).toMatchObject({
    path: '/auth/admin/guardian-review-cases',
    options: { query: { after: null, limit: 25 }, timeoutMs: 15000 },
  })
  f.reply({ cases: [], nextCursor: caseId })
  expect((await f.handlers.list(request())).status).toBe(503)
  f.reply({ cases: [{ receipt: pending(), canAccept: true }], nextCursor: null })
  expect((await f.handlers.list(request())).status).toBe(503)
})

test('preparação refaz o comando e correlaciona nonce, perfil, destinatário, operação e permissões', async () => {
  const f = fixture(),
    command = prepare()
  for (const extra of [{ actorId }, { approved: true }, { requestedBySessionId: sid }])
    expect((await f.handlers.prepare(request('POST', { ...command, ...extra }))).status).toBe(400)
  expect(f.calls).toHaveLength(0)
  f.reply(pending(), 201)
  expect((await f.handlers.prepare(request('POST', command))).status).toBe(201)
  expect(f.calls[0]).toMatchObject({
    path: '/auth/admin/guardian-review-cases',
    options: { method: 'POST', body: command, timeoutMs: 15000 },
  })
  for (const change of [
    { caseId: randomUUID() },
    { profileId: randomUUID() },
    { targetUserId: randomUUID() },
    { reason: 'dispute' },
    { permissions: ['manage_consents'] },
  ]) {
    f.reply({ ...pending(), ...change }, 201)
    expect((await f.handlers.prepare(request('POST', command))).status).toBe(503)
  }
})

test('inspeção privada e decisão são vinculadas ao caso, com conferência explícita e corpo limitado', async () => {
  const f = fixture(),
    inspection = {
      receipt: pending(),
      inspectionHash: 'a'.repeat(64),
      profile: {
        name: 'Perfil sintético',
        birthDate: '2015-01-01',
        ageVersion: 1,
        custodyKind: 'family_account',
      },
      target: {
        name: 'Pessoa sintética',
        active: true,
        guardianVersion: null,
        authorityRef: null,
        permissions: [],
      },
      currentGuardians: [],
      canDecide: true,
    }
  expect((await f.handlers.inspect(request(), context('inválido'))).status).toBe(400)
  expect(f.calls).toHaveLength(0)
  f.reply(inspection)
  expect((await f.handlers.inspect(request(), context())).status).toBe(200)
  f.reply({ ...inspection, receipt: { ...pending(), caseId: randomUUID() } })
  expect((await f.handlers.inspect(request(), context())).status).toBe(503)
  const before = f.calls.length
  expect(
    (await f.handlers.decide(request('POST', { ...decision(), reviewConfirmed: false }), context()))
      .status,
  ).toBe(400)
  expect(
    (
      await f.handlers.decide(
        request('POST', { ...decision(), evidence: 'x'.repeat(8192) }),
        context(),
      )
    ).status,
  ).toBe(413)
  expect(f.calls).toHaveLength(before)
  f.reply({
    ...pending(),
    state: 'awaiting_acceptance',
    version: 2,
    reviewedAt: '2026-12-11T12:05:00.000Z',
  })
  expect((await f.handlers.decide(request('POST', decision()), context())).status).toBe(200)
  f.reply(pending())
  expect((await f.handlers.decide(request('POST', decision()), context())).status).toBe(503)
})

test('recusa de identidade recente é preservada, e erros inesperados não expõem informações do Auth', async () => {
  const f = fixture()
  f.reply({ error: { code: 'PARENT_REAUTH_REQUIRED', message: 'segredo' } }, 403)
  const result = await f.handlers.prepare(request('POST', prepare()))
  expect(result.status).toBe(403)
  expect(await result.text()).not.toContain('segredo')
  for (const [body, status] of [
    [{ error: { code: 'PARENT_REAUTH_REQUIRED', message: 'segredo' } }, 500],
    [{ error: { code: 'INTERNAL_SQL', message: 'segredo' } }, 409],
  ] satisfies [unknown, number][]) {
    f.reply(body, status)
    const response = await f.handlers.prepare(request('POST', prepare()))
    expect(response.status).toBe(503)
    expect(await response.text()).not.toContain('segredo')
  }
})
