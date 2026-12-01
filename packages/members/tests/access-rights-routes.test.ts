import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { AccessDecision } from '@sistemazero/core/access-rights'
import { createLogger } from '@sistemazero/core/logging'
import { REGULAR_SESSION_HEADER } from '@sistemazero/core/security'
import { type AnyElysia, Elysia } from 'elysia'
import type { AccessOperationsService } from '../src/application/access-rights/access-operations.service'
import { buildErrorResponse } from '../src/interfaces/http/error-handler'
import { accessRightsAdminRoutes } from '../src/interfaces/http/routes/access-rights-admin.routes'
import { accessRightsInternalRoutes } from '../src/interfaces/http/routes/access-rights-internal.routes'
import { arquipelagoInternalRoutes } from '../src/interfaces/http/routes/arquipelago-internal.routes'
import { familyAccessRoutes } from '../src/interfaces/http/routes/family-access.routes'

const RIGHTS = 'rights-token-0123456789abcdef0123456789'
const ARQ = 'arquipelago-token-0123456789abcdef012345'
const INTERNAL = 'internal-token-0123456789'
const actor = { userId: randomUUID(), profileId: randomUUID(), sessionId: randomUUID() }
const allowed: AccessDecision = {
  status: 'allowed',
  authority: 'license',
  sourceGrantIds: [randomUUID()],
  actions: ['execute'],
  validUntil: '2026-12-01T12:00:02.000Z',
  authorizationVersion: 1,
}

const logger = createLogger({ level: 'error' })
/** O mesmo mapeamento de erros do servidor (401/403/422/503 em vez de 500). */
function withErrors(plugin: AnyElysia) {
  return new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const { status, body } = buildErrorResponse({ code, error, logger })
      set.status = status
      return body
    })
    .use(plugin)
}

function call(app: { handle(r: Request): Promise<Response> }, path: string, init: RequestInit) {
  return app.handle(new Request(`http://members.test${path}`, init))
}
const json = (body: unknown, headers: Record<string, string>) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json', ...headers },
  body: JSON.stringify(body),
})

describe('P1-03: fronteira privada dos direitos', () => {
  const asked: unknown[] = []
  const deps = (token: string | undefined) => ({
    learner: {
      decide: async (input: unknown): Promise<AccessDecision> => {
        asked.push(input)
        return allowed
      },
    },
    guardianCoverage: { coverage: async () => ({ profiles: [] }) },
    continuity: { recordStart: async () => [] },
    rights: {
      applySource: async () => ({ operationId: randomUUID(), version: 1 }),
      allocate: async () => ({ operationId: randomUUID(), version: 1 }),
      release: async () => ({ operationId: randomUUID(), version: 2 }),
    },
    clock: () => new Date('2026-12-01T12:00:00.000Z'),
    token,
  })
  const body = { actor, resource: { kind: 'arquipelago', worldRef: 'vagalume' }, action: 'execute' }

  test('sem token configurado, token errado ou identidade do navegador: recusa', async () => {
    const closed = withErrors(accessRightsInternalRoutes(deps(undefined)))
    expect(
      (
        await call(
          closed,
          '/members/internal/access/decisions',
          json(body, { 'x-access-rights-token': RIGHTS }),
        )
      ).status,
    ).toBe(401)
    const app = withErrors(accessRightsInternalRoutes(deps(RIGHTS)))
    expect(
      (
        await call(
          app,
          '/members/internal/access/decisions',
          json(body, { 'x-access-rights-token': 'outro-token-qualquer-0123456789abcdef' }),
        )
      ).status,
    ).toBe(401)
    expect(
      (
        await call(
          app,
          '/members/internal/access/decisions',
          json(body, { 'x-access-rights-token': RIGHTS, 'x-auth-user-id': actor.userId }),
        )
      ).status,
    ).toBe(401)
    expect(asked).toHaveLength(0)
  })

  test('decisão S2S responde a AccessDecision sem cache e recusa recurso nativo alheio', async () => {
    const app = withErrors(accessRightsInternalRoutes(deps(RIGHTS)))
    const ok = await call(
      app,
      '/members/internal/access/decisions',
      json(body, { 'x-access-rights-token': RIGHTS }),
    )
    expect(ok.status).toBe(200)
    expect(ok.headers.get('cache-control')).toBe('private, no-store')
    expect(await ok.json()).toEqual(allowed)
    const foreign = await call(
      app,
      '/members/internal/access/decisions',
      json(
        {
          ...body,
          resource: { kind: 'profile_native', profileId: randomUUID(), feature: 'avatar' },
        },
        { 'x-access-rights-token': RIGHTS },
      ),
    )
    expect(foreign.status).not.toBe(200)
  })
})

describe('P1-03: direito ao jogo pelo Members', () => {
  const app = withErrors(
    arquipelagoInternalRoutes({
      kidsJourney: { staffPreview: async () => ({ policyVersion: 1 }) } as never,
      adultJourney: { policy: async () => ({ version: 0, policy: { stages: [] } }) } as never,
      leituras: {} as never,
      objetivos: {} as never,
      direito: {
        learner: {
          decide: async (input) => {
            expect(input.resource).toEqual({ kind: 'arquipelago', worldRef: 'vagalume' })
            return allowed
          },
        },
        cobertura: {
          coverage: async (input) => ({
            profiles: input.profileIds.map((profileId) => ({ state: 'not_covered', profileId })),
          }),
          coveredProfiles: async (ids) => ids.slice(0, 1),
        },
      },
      token: ARQ,
    }),
  )

  test('o jogo pergunta o direito da sessão; recurso é sempre o Arquipélago', async () => {
    const response = await call(
      app,
      '/members/internal/arquipelago/direito',
      json({ actor }, { 'x-arquipelago-token': ARQ }),
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(allowed)
    const invalid = await call(
      app,
      '/members/internal/arquipelago/direito',
      json({ actor, action: 'manage' }, { 'x-arquipelago-token': ARQ }),
    )
    expect(invalid.status).toBe(400)
  })

  test('cobertura do responsável e casas visitáveis', async () => {
    const parent = { userId: randomUUID(), sessionId: randomUUID() }
    const perfis = [randomUUID(), randomUUID()]
    const card = await call(
      app,
      '/members/internal/arquipelago/cobertura',
      json({ actor: parent, perfis }, { 'x-arquipelago-token': ARQ }),
    )
    expect((await card.json()).profiles).toHaveLength(2)
    const houses = await call(
      app,
      '/members/internal/arquipelago/cobertura-das-casas',
      json({ perfis }, { 'x-arquipelago-token': ARQ }),
    )
    expect(await houses.json()).toEqual({ cobertos: [perfis[0]] })
    const noToken = await call(
      app,
      '/members/internal/arquipelago/cobertura-das-casas',
      json({ perfis }, {}),
    )
    expect(noToken.status).toBe(401)
  })
})

describe('P1-03: operação da equipe e leitura do responsável', () => {
  const writes: string[] = []
  const service = {
    profileState: async (_actor: unknown, profileId: string) => ({ profileId }),
    coverage: async () => ({ state: 'not_covered' }),
    shadowSummary: async () => ({ counts: [] }),
    legacyInventory: async () => ({ totals: {} }),
    grantManual: async (actor: { userId: string }) => {
      writes.push(actor.userId)
      return { operationId: randomUUID(), version: 1 }
    },
    revokeManual: async () => ({ operationId: randomUUID(), version: 2 }),
  } as unknown as AccessOperationsService
  const admin = withErrors(
    accessRightsAdminRoutes({ service, internalToken: INTERNAL, requireAdminEnabled: true }),
  )
  const team = (role: string, extra: Record<string, string> = {}) => ({
    'x-internal-token': INTERNAL,
    'x-auth-user-id': randomUUID(),
    'x-auth-user-role': role,
    'x-auth-user-status': 'active',
    [REGULAR_SESSION_HEADER]: randomUUID(),
    ...extra,
  })
  const grant = {
    operationId: randomUUID(),
    profileId: randomUUID(),
    resource: { kind: 'arquipelago', worldRef: 'vagalume' },
    actions: ['execute'],
    endsAt: '2026-12-20T00:00:00.000Z',
    reason: 'Teste de homologação',
  }

  test('equipe lê; só administração concede; suporte não concede', async () => {
    const read = await call(admin, `/members/admin/access-rights/profiles/${grant.profileId}`, {
      headers: team('staff'),
    })
    expect(read.status).toBe(200)
    expect(await read.json()).toEqual({ profileId: grant.profileId })
    expect(read.headers.get('cache-control')).toBe('private, no-store')
    expect(
      (await call(admin, '/members/admin/access-rights/manual-grants', json(grant, team('staff'))))
        .status,
    ).toBe(403)
    expect(
      (
        await call(
          admin,
          '/members/admin/access-rights/manual-grants',
          json(grant, team('admin', { 'x-auth-impersonator-id': randomUUID() })),
        )
      ).status,
    ).toBe(403)
    expect(writes).toHaveLength(0)
    expect(
      (await call(admin, '/members/admin/access-rights/manual-grants', json(grant, team('admin'))))
        .status,
    ).toBe(200)
    expect(writes).toHaveLength(1)
    expect(
      (
        await call(admin, '/members/admin/access-rights/legacy-inventory', {
          headers: team('member'),
        })
      ).status,
    ).toBe(403)
  })

  test('responsável só pela sessão dos pais, sem suporte e sem perfil da criança', async () => {
    const reads: unknown[] = []
    const app = withErrors(
      familyAccessRoutes({
        service: {
          familyAccess: async (parent, profileId) => {
            reads.push({ parent, profileId })
            return { profileId, sources: [], grants: [], allocations: [], works: [] }
          },
        },
        internalToken: INTERNAL,
      }),
    )
    const profileId = randomUUID()
    const parent = {
      'x-internal-token': INTERNAL,
      'x-auth-user-id': randomUUID(),
      'x-auth-kids-context': 'parent',
      'x-auth-kids-session-id': randomUUID(),
    }
    expect(
      (
        await call(app, `/members/parents/family-access?profileId=${profileId}`, {
          headers: parent,
        })
      ).status,
    ).toBe(200)
    for (const headers of [
      { ...parent, 'x-auth-account-id': randomUUID() },
      { ...parent, 'x-auth-kids-context': 'student' },
      { ...parent, 'x-auth-impersonator-id': randomUUID() },
      { ...parent, 'x-auth-kids-session-id': 'sem-sessao' },
    ])
      expect(
        (await call(app, `/members/parents/family-access?profileId=${profileId}`, { headers }))
          .status,
      ).not.toBe(200)
    expect(reads).toHaveLength(1)
  })
})
