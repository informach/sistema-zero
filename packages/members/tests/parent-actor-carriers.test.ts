import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import {
  KIDS_IDENTITY_HEADERS,
  REGULAR_SESSION_AUTH_TIME_HEADER,
  REGULAR_SESSION_HEADER,
} from '@sistemazero/core/security'
import { type AnyElysia, Elysia } from 'elysia'
import { GuardianCoverageService } from '../src/application/access-rights/guardian-coverage.service'
import type { GuardianAuthorizationAuthority } from '../src/domain/ports/guardian-authorization.port'
import { buildErrorResponse } from '../src/interfaces/http/error-handler'
import { resolveParentActor } from '../src/interfaces/http/parent-actor'
import { familyAccessRoutes } from '../src/interfaces/http/routes/family-access.routes'
import { familyProfileSourcesRoutes } from '../src/interfaces/http/routes/family-profile-sources.routes'
import { scholarshipRoutes } from '../src/interfaces/http/routes/scholarship.routes'

const INTERNAL = 'internal-token-0123456789'
const userId = randomUUID()
const sid = randomUUID()
const kids = {
  'x-auth-user-id': userId,
  [KIDS_IDENTITY_HEADERS.context]: 'parent',
  [KIDS_IDENTITY_HEADERS.sessionId]: sid,
  [KIDS_IDENTITY_HEADERS.authTime]: '1796300000',
}
const regular = {
  'x-auth-user-id': userId,
  [REGULAR_SESSION_HEADER]: sid,
  [REGULAR_SESSION_AUTH_TIME_HEADER]: '1796300000',
}
/** Declaram o responsável mas não formam portador (ou são de outra pessoa/contexto). */
const refused: Record<string, string>[] = [
  // A sessão adulta do Kids saiu na camada 3 do corte: os headers dela não portam mais.
  kids,
  { ...regular, ...kids },
  { ...regular, 'x-auth-account-id': randomUUID() },
  { ...regular, 'x-auth-impersonator-id': randomUUID() },
  { ...regular, 'x-auth-impersonation-mode': 'write' },
  { ...regular, 'x-auth-desktop-device-id': randomUUID() },
  { ...regular, [KIDS_IDENTITY_HEADERS.context]: 'student' },
  { ...regular, [REGULAR_SESSION_HEADER]: 'nao-e-uuid' },
  { ...kids, 'x-auth-account-id': randomUUID() },
  { ...kids, 'x-auth-impersonator-id': randomUUID() },
  { ...kids, 'x-auth-desktop-device-id': randomUUID() },
  { ...kids, [KIDS_IDENTITY_HEADERS.context]: 'student' },
  { ...kids, [KIDS_IDENTITY_HEADERS.sessionId]: 'sem-sessao' },
  { 'x-auth-user-id': userId },
]

const logger = createLogger({ level: 'error' })
function withErrors(plugin: AnyElysia) {
  return new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const { status, body } = buildErrorResponse({ code, error, logger })
      set.status = status
      return body
    })
    .use(plugin)
}
const call = (app: AnyElysia, path: string, headers: Record<string, string>) =>
  app.handle(new Request(`http://members.test${path}`, { headers }))

describe('ator responsável: só a sessão regular própria, pela regra do core', () => {
  test('a sessão regular própria vira o ator (id da família); a adulta do Kids, não', () => {
    expect(() => resolveParentActor(kids)).toThrow()
    expect(resolveParentActor(regular)).toEqual({ userId, sessionId: sid })
    expect(resolveParentActor({ ...regular, [REGULAR_SESSION_AUTH_TIME_HEADER]: '' })).toEqual({
      userId,
      sessionId: sid,
    })
  })

  test('mistura, perfil, aluno, suporte, desktop e SID ilegível são recusados', () => {
    for (const headers of refused) expect(() => resolveParentActor(headers)).toThrow()
  })
})

describe('rotas que tinham a regra copiada agora aceitam o SID regular', () => {
  const profileId = randomUUID()
  const familyId = randomUUID()

  test('acompanhamento da cobertura (family-access)', async () => {
    const reads: unknown[] = []
    const app = withErrors(
      familyAccessRoutes({
        service: {
          familyAccess: async (parent, id) => {
            reads.push(parent)
            return { profileId: id, sources: [], grants: [], allocations: [], works: [] }
          },
        },
        internalToken: INTERNAL,
      }),
    )
    const path = `/members/parents/family-access?profileId=${profileId}`
    for (const headers of [regular])
      expect((await call(app, path, { ...headers, 'x-internal-token': INTERNAL })).status).toBe(200)
    for (const headers of refused)
      expect((await call(app, path, { ...headers, 'x-internal-token': INTERNAL })).status).toBe(403)
    expect(reads).toEqual([{ userId, sessionId: sid }])
  })

  test('fontes de perfil da família e bolsas da família', async () => {
    const seen: unknown[] = []
    const sources = withErrors(
      familyProfileSourcesRoutes({
        service: {
          list: async (actor: unknown) => {
            seen.push(actor)
            return { items: [], nextCursor: null }
          },
        } as never,
        internalToken: INTERNAL,
      }),
    )
    const scholarships = withErrors(
      scholarshipRoutes({
        service: {
          familyScholarships: async (actor: unknown) => {
            seen.push(actor)
            return { items: [] }
          },
        } as never,
        internalToken: INTERNAL,
      } as never),
    )
    const paths: [AnyElysia, string][] = [
      [sources, `/members/parents/families/${familyId}/profile-sources`],
      [scholarships, `/members/parents/families/${familyId}/scholarships`],
    ]
    for (const [app, path] of paths) {
      for (const headers of [regular])
        expect((await call(app, path, { ...headers, 'x-internal-token': INTERNAL })).status).toBe(
          200,
        )
      for (const headers of refused)
        expect((await call(app, path, { ...headers, 'x-internal-token': INTERNAL })).status).toBe(
          403,
        )
    }
    expect(seen).toHaveLength(2)
  })

  test('sessão regular SEM guarda da criança recebe 404, sem nenhum dado do perfil', async () => {
    const clock = () => new Date('2026-12-04T12:00:00.000Z')
    const asked: unknown[] = []
    const guardian: GuardianAuthorizationAuthority = {
      authorize: async (request) => {
        asked.push(request)
        return {
          ...request,
          allowed: false,
          authorizationVersion: null,
          validUntil: '2026-12-04T12:00:01.000Z',
        }
      },
    }
    let stateRead = false
    const app = withErrors(
      familyAccessRoutes({
        service: new GuardianCoverageService({
          guardian,
          clock,
          operations: {
            profileState: async () => {
              stateRead = true
              throw new Error('não deveria ler o perfil')
            },
          },
        } as never),
        internalToken: INTERNAL,
      }),
    )
    const response = await call(app, `/members/parents/family-access?profileId=${profileId}`, {
      ...regular,
      'x-internal-token': INTERNAL,
    })
    expect(response.status).toBe(404)
    const body = await response.text()
    expect(body.includes(profileId)).toBe(false)
    expect(stateRead).toBe(false)
    expect(asked).toEqual([
      { actor: { userId, sessionId: sid }, profileId, permission: 'read_progress' },
    ])
  })
})
