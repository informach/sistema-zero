import { describe, expect, test } from 'bun:test'
import type {
  DeclareExistingProfileAgeCommand,
  ParentAgeRegularizationView,
} from '@sistemazero/core/assurance/parent-age-declaration'
import type { SessionUser } from '../src/lib/types'
import { createParentAgeDeclarationRoutes } from '../src/routes/parent-age-declaration'

const profileId = '44444444-aaaa-4444-8444-444444444444',
  sessionId = '33333333-aaaa-4333-8333-333333333333',
  requestId = '66666666-aaaa-4666-8666-666666666666'
const parent: SessionUser = {
  id: '22222222-aaaa-4222-8222-222222222222',
  email: 'parent@example.test',
  firstName: 'Pessoa',
  lastName: 'Teste',
  role: 'customer',
  status: 'active',
  kids: { kind: 'parent', sessionId, authenticatedAt: 1_800_000_000 },
}
const terms = {
  policyId: '55555555-aaaa-4555-8555-555555555555',
  policyVersion: '1',
  methodRef: '77777777-aaaa-4777-8777-777777777777',
  bodySha256: 'a'.repeat(64),
  rationale: 'Política sintética para esta declaração.',
}
const view: ParentAgeRegularizationView = {
  profileId,
  label: 'Lua',
  birthDate: '2016-04-10',
  profileAgeVersion: 3,
  guardianAuthorizationVersion: 2,
  status: { state: 'declaration_available', terms },
}
const command: DeclareExistingProfileAgeCommand = {
  requestId,
  expectedProfileAgeVersion: 3,
  expectedGuardianVersion: 2,
  declaration: {
    policyId: terms.policyId,
    policyVersion: terms.policyVersion,
    methodRef: terms.methodRef,
    reviewedBodySha256: terms.bodySha256,
    confirmation: 'i_declare_birth_date_for_this_child',
  },
}
const receipt = {
  requestId,
  profileId,
  profileAgeVersion: 3,
  assessmentId: '88888888-aaaa-4888-8888-888888888888',
  recordedAt: '2026-12-02T12:00:00.000Z',
}
function fixture(body: unknown = view, status = 200, user: SessionUser | null = parent) {
  const calls: {
    path: string
    options: Parameters<Parameters<typeof createParentAgeDeclarationRoutes>[1]>[1]
  }[] = []
  const routes = createParentAgeDeclarationRoutes(
    { getSession: async () => user },
    async (path, options) => {
      calls.push({ path, options })
      return { status, body }
    },
  )
  return { routes, calls }
}
function request(body?: unknown, headers: Record<string, string> = {}) {
  return new Request(`https://kids.test/api/parents/children/${profileId}/declaracao-etaria`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'x-sz-session': sessionId, 'content-type': 'application/json', ...headers },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
}
const context = { params: Promise.resolve({ id: profileId }) }
describe('declaração etária parental no BFF', () => {
  test('exige sessão própria e SID do documento antes de chamar o Auth', async () => {
    for (const user of [
      null,
      { ...parent, kids: undefined },
      { ...parent, act: { sub: profileId, mode: 'readonly' as const } },
      { ...parent, activeProfile: { accountId: parent.id } },
    ]) {
      const f = fixture(view, 200, user)
      expect((await f.routes.GET(request(), context)).status).toBe(user === null ? 401 : 403)
      expect((await f.routes.POST(request(command), context)).status).toBe(
        user === null ? 401 : 403,
      )
      expect(f.calls).toHaveLength(0)
    }
    const f = fixture()
    expect(
      (await f.routes.GET(request(undefined, { 'x-sz-session': profileId }), context)).status,
    ).toBe(409)
    expect(f.calls).toHaveLength(0)
  })
  test('devolve somente o cadastro correlacionado e privado', async () => {
    const f = fixture(),
      input = request(),
      response = await f.routes.GET(input, context)
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toEqual(view)
    expect(f.calls[0]).toEqual({
      path: `/auth/parents/profiles/${profileId}/age-declaration`,
      options: { signal: input.signal },
    })
    expect(
      (await fixture({ ...view, profileId: parent.id }).routes.GET(request(), context)).status,
    ).toBe(503)
    expect(
      (await fixture({ ...view, reviewNote: 'privado' }).routes.GET(request(), context)).status,
    ).toBe(503)
  })
  test('recusa CSRF e campos de autoridade antes de enviar uma declaração', async () => {
    const f = fixture(receipt)
    expect(
      (await f.routes.POST(request(command, { origin: 'https://foreign.test' }), context)).status,
    ).toBe(403)
    for (const extra of [
      { outcome: 'verified' },
      { birthDate: '2018-01-10' },
      { actorId: parent.id },
      { sessionId },
    ])
      expect((await f.routes.POST(request({ ...command, ...extra }), context)).status).toBe(400)
    expect(f.calls).toHaveLength(0)
  })
  test('preserva nonce e versões, sem promover o recibo a qualificação atual', async () => {
    const f = fixture(receipt),
      input = request(command),
      response = await f.routes.POST(input, context)
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(receipt)
    expect(f.calls[0]?.options.body).toEqual(command)
    for (const invalid of [
      { ...receipt, requestId: parent.id },
      { ...receipt, profileAgeVersion: 4 },
      { ...receipt, allowed: true },
    ])
      expect((await fixture(invalid).routes.POST(request(command), context)).status).toBe(503)
  })
  test('preserva conflitos, login recente e falhas sem classificar como pendência conhecida', async () => {
    for (const [status, code] of [
      [409, 'AGE_ASSESSMENT_CONFLICT'],
      [409, 'GUARDIAN_VERSION_CONFLICT'],
      [403, 'PARENT_REAUTH_REQUIRED'],
      [503, 'AGE_ASSESSMENT_UNAVAILABLE'],
    ] as const) {
      const f = fixture({ error: { code } }, status),
        response = await f.routes.POST(request(command), context)
      expect(response.status).toBe(status)
      expect(await response.json()).toMatchObject({
        error: { code: status === 503 ? 'SERVICE_UNAVAILABLE' : code },
      })
    }
  })
  test('rota ausente é indisponibilidade; somente PROFILE_NOT_FOUND conhecido recusa o cadastro', async () => {
    for (const code of ['NOT_FOUND', 'PROFILE_NOT_FOUND']) {
      const f = fixture(
        { error: { code, message: 'Detalhe interno que não deve atravessar.' } },
        404,
      )
      const status = code === 'PROFILE_NOT_FOUND' ? 403 : 503
      for (const response of [
        await f.routes.GET(request(), context),
        await f.routes.POST(request(command), context),
      ]) {
        expect(response.status).toBe(status)
        expect(await response.text()).not.toContain('Detalhe interno')
      }
    }
  })
})
