import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import type { SessionUser } from '../src/lib/types'
import { createFamilyProfileCreationRoutes } from '../src/routes/family-profile-creation'

const userId = randomUUID(),
  sessionId = randomUUID(),
  familyId = randomUUID(),
  profileId = randomUUID(),
  attemptId = randomUUID(),
  sha = 'a'.repeat(64)
const parent: SessionUser = {
  id: userId,
  email: 'responsavel@example.test',
  firstName: 'Ana',
  lastName: 'Teste',
  role: 'customer',
  status: 'active',
  kids: { kind: 'parent', sessionId, authenticatedAt: 1796000000 },
}
type Deps = Parameters<typeof createFamilyProfileCreationRoutes>[0]
function fixture(user: SessionUser | null = parent, body: unknown = {}, status = 200) {
  const calls: { path: string; options: Parameters<Deps['gateway']>[1] }[] = []
  const routes = createFamilyProfileCreationRoutes({
    session: { getSession: async () => user },
    logger: createLogger({ level: 'error' }),
    gateway: async (path, options) => {
      calls.push({ path, options })
      return { status, body }
    },
  })
  return { routes, calls }
}
function request(method = 'GET', body?: unknown, headers: Record<string, string> = {}) {
  return new Request('https://kids.test/api/parents/familias', {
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
const context = (id: string = familyId) => ({ params: Promise.resolve({ id }) })
const source = { kind: 'purchase', id: randomUUID(), version: 1 }
const command = {
  requestId: randomUUID(),
  expectedFamilyVersion: 1,
  source,
  child: { name: 'Criança Teste', publicNickname: 'Cria', birthDate: '2017-01-02' },
  declaration: {
    policyId: randomUUID(),
    policyVersion: randomUUID(),
    textVersion: 'v1',
    reviewedBodySha256: sha,
    confirmation: 'i_accept_responsibility_for_this_child',
  },
  ageDeclaration: {
    policyId: randomUUID(),
    policyVersion: randomUUID(),
    methodRef: randomUUID(),
    reviewedBodySha256: sha,
    confirmation: 'i_declare_birth_date_for_this_child',
  },
}
const admission = {
  profileId,
  attemptId,
  version: 1,
  state: 'pending',
  source,
  failureCode: null,
}

test('criação repassa só o comando estrito, com a família do caminho, e aceita 202', async () => {
  const f = fixture(
    parent,
    {
      requestId: command.requestId,
      profileId,
      familyId,
      admission: 'pending',
      responsibility: 'confirmed',
    },
    202,
  )
  const response = await f.routes.create.POST(request('POST', command), context())
  expect(response.status).toBe(202)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(f.calls[0]?.path).toBe(`/auth/families/${familyId}/profiles`)
  expect(f.calls[0]?.options.body).toEqual(command)
  // Família no corpo, campo extra ou outra origem não chegam ao gateway.
  const extra = fixture()
  expect(
    (await extra.routes.create.POST(request('POST', { ...command, familyId }), context())).status,
  ).toBe(400)
  expect(
    (
      await extra.routes.create.POST(
        request('POST', command, { origin: 'https://outro.test', 'sec-fetch-site': 'cross-site' }),
        context(),
      )
    ).status,
  ).toBe(403)
  expect((await extra.routes.create.POST(request('POST', command), context('x'))).status).toBe(400)
  expect(extra.calls).toEqual([])
})

test('sessão de perfil, suporte ou sem sessão não alcançam a família', async () => {
  const profile = fixture({ ...parent, activeProfile: { accountId: userId, name: 'X' } })
  expect((await profile.routes.families.GET(request())).status).toBe(403)
  const support = fixture({
    ...parent,
    act: { sub: randomUUID(), email: 'e@x.test', name: 'E', mode: 'write' },
  })
  expect((await support.routes.families.GET(request())).status).toBe(403)
  const none = fixture(null)
  expect((await none.routes.families.GET(request())).status).toBe(401)
  expect([...profile.calls, ...support.calls, ...none.calls]).toEqual([])
})

test('consulta e troca da admissão usam o perfil do caminho e validam a resposta', async () => {
  const read = fixture(parent, admission)
  const view = await read.routes.admission.GET(request(), context(profileId))
  expect(view.status).toBe(200)
  expect(read.calls[0]?.path).toBe(`/auth/profiles/${profileId}/admission`)
  const change = fixture(parent, { ...admission, state: 'waiting_predecessor' }, 202)
  const body = {
    requestId: randomUUID(),
    expectedAttemptId: attemptId,
    expectedVersion: 1,
    action: 'cancel',
  }
  const changed = await change.routes.change.POST(request('POST', body), context(profileId))
  expect(changed.status).toBe(202)
  expect(change.calls[0]?.options.body).toEqual(body)
  const torn = fixture(parent, { profileId }, 200)
  expect((await torn.routes.admission.GET(request(), context(profileId))).status).toBe(503)
})

test('fontes preservam cursor/limite até o Gateway e recusam query fora do contrato', async () => {
  const cursor = `purchase:${randomUUID()}`
  const f = fixture(parent, { familyId, sources: [], page: { limit: 1, nextCursor: cursor } })
  const query = new Request(
    `https://kids.test/api/parents/familias/${familyId}/fontes?limit=1&cursor=${encodeURIComponent(cursor)}`,
    { headers: request().headers },
  )
  const response = await f.routes.sources.GET(query, context())
  expect(response.status).toBe(200)
  expect(f.calls[0]?.options.query).toEqual({ limit: 1, cursor })
  expect(await response.json()).toMatchObject({ page: { nextCursor: cursor } })
  const invalid = fixture()
  expect(
    (
      await invalid.routes.sources.GET(
        new Request(`${query.url}&extra=1`, { headers: request().headers }),
        context(),
      )
    ).status,
  ).toBe(400)
  expect(invalid.calls).toHaveLength(0)
})

test('resposta válida de outra operação, família ou perfil não é repassada', async () => {
  const preparation = {
    requestId: command.requestId,
    familyId,
    profileId,
    admission: 'pending',
    responsibility: 'confirmed',
  }
  for (const wrong of [
    { ...preparation, familyId: randomUUID() },
    { ...preparation, requestId: randomUUID() },
  ]) {
    const target = fixture(parent, wrong, 202)
    expect((await target.routes.create.POST(request('POST', command), context())).status).toBe(503)
  }
  const view = fixture(parent, { ...admission, profileId: randomUUID() })
  expect((await view.routes.admission.GET(request(), context(profileId))).status).toBe(503)
  const change = fixture(parent, { ...admission, profileId: randomUUID() }, 202)
  expect(
    (
      await change.routes.change.POST(
        request('POST', {
          requestId: randomUUID(),
          expectedAttemptId: attemptId,
          expectedVersion: 1,
          action: 'cancel',
        }),
        context(profileId),
      )
    ).status,
  ).toBe(503)
  const sources = fixture(parent, {
    familyId: randomUUID(),
    sources: [],
    page: { limit: 50, nextCursor: null },
  })
  expect((await sources.routes.sources.GET(request(), context())).status).toBe(503)
})

test('erros do Auth viram recados conhecidos sem vazar detalhes', async () => {
  const conflict = fixture(parent, { error: { code: 'FAMILY_STATE_CONFLICT', message: 'x' } }, 409)
  const response = await conflict.routes.create.POST(request('POST', command), context())
  expect(response.status).toBe(409)
  expect(await response.json()).toMatchObject({ error: { code: 'FAMILY_STATE_CONFLICT' } })
  const reauth = fixture(parent, { error: { code: 'PARENT_REAUTH_REQUIRED' } }, 403)
  expect(
    await (await reauth.routes.create.POST(request('POST', command), context())).json(),
  ).toMatchObject({ error: { code: 'PARENT_REAUTH_REQUIRED' } })
  const down = fixture(parent, {}, 500)
  expect((await down.routes.terms.GET(request())).status).toBe(503)
})
