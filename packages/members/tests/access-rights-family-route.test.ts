import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import { REGULAR_SESSION_HEADER } from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import { AccessOperationsService } from '../src/application/access-rights/access-operations.service'
import type { FamilyAccessSources } from '../src/domain/ports/access-rights-operations.port'
import { buildErrorResponse } from '../src/interfaces/http/error-handler'
import { accessRightsAdminRoutes } from '../src/interfaces/http/routes/access-rights-admin.routes'

/**
 * Ficha da família no admin (melhoria do admin, Lote 6): de onde vem o acesso da família, com a
 * mesma leitura autorizada do estado do perfil (sessão regular própria da equipe, atestada).
 */
const INTERNAL = 'internal-token-0123456789'
const FAMILY = randomUUID()
const logger = createLogger({ level: 'error' })

const sources: FamilyAccessSources = {
  familyId: FAMILY,
  truncated: false,
  sources: [
    {
      kind: 'purchase',
      id: randomUUID(),
      version: 1,
      state: 'active',
      profileCapacity: 2,
      updatedAt: '2026-03-01T12:00:00.000Z',
      ending: null,
    },
  ],
  grants: [],
  allocations: [],
}

function app(familySources = true) {
  const asked: string[] = []
  const service = new AccessOperationsService({
    operations: {} as never,
    rights: {} as never,
    clock: () => new Date('2026-03-03T13:00:00.000Z'),
    logger,
    // A autoridade do Auth: a mesma pessoa e sessão, janela de 1 segundo a partir de agora.
    admin: {
      read: async (request: unknown) => ({
        state: 'resolved',
        request,
        role: 'staff',
        userVersion: 1,
        checkedAt: '2026-03-03T13:00:00.000Z',
        validUntil: '2026-03-03T13:00:01.000Z',
      }),
    } as never,
    ...(familySources
      ? {
          familySources: {
            familySources: async (familyId: string) => {
              asked.push(familyId)
              return sources
            },
          },
        }
      : {}),
  })
  const server = new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const { status, body } = buildErrorResponse({ code, error, logger })
      set.status = status
      return body
    })
    .use(accessRightsAdminRoutes({ service, internalToken: INTERNAL, requireAdminEnabled: true }))
  return { server, asked }
}

const headers = (extra: Record<string, string> = {}) => ({
  'x-internal-token': INTERNAL,
  'x-auth-user-id': randomUUID(),
  'x-auth-user-role': 'staff',
  'x-auth-user-status': 'active',
  [REGULAR_SESSION_HEADER]: randomUUID(),
  ...extra,
})

const get = (server: Elysia, path: string, h: Record<string, string>) =>
  server.handle(new Request(`http://members.test${path}`, { headers: h }))

describe('fontes de acesso da família', () => {
  test('a equipe lê as fontes da família pela sessão regular própria', async () => {
    const { server, asked } = app()
    const res = await get(
      server as never,
      `/members/admin/access-rights/families/${FAMILY}`,
      headers(),
    )
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    expect(((await res.json()) as FamilyAccessSources).sources[0]?.kind).toBe('purchase')
    expect(asked).toEqual([FAMILY])
  })

  test('sem a sessão regular própria da equipe, nada', async () => {
    const { server } = app()
    const h = headers()
    delete (h as Record<string, string>)[REGULAR_SESSION_HEADER]
    const res = await get(server as never, `/members/admin/access-rights/families/${FAMILY}`, h)
    expect(res.status).toBe(401)
  })

  test('sessão de suporte não lê', async () => {
    const { server } = app()
    const res = await get(
      server as never,
      `/members/admin/access-rights/families/${FAMILY}`,
      headers({ 'x-auth-impersonator-id': randomUUID() }),
    )
    expect(res.status).toBe(403)
  })

  test('id que não é UUID não chega ao serviço', async () => {
    const { server, asked } = app()
    const res = await get(server as never, '/members/admin/access-rights/families/x', headers())
    expect(res.status).toBeGreaterThanOrEqual(400)
    expect(res.status).toBeLessThan(500)
    expect(asked).toEqual([])
  })

  test('sem o leitor configurado, a rota responde indisponível em vez de vazio', async () => {
    const { server } = app(false)
    const res = await get(
      server as never,
      `/members/admin/access-rights/families/${FAMILY}`,
      headers(),
    )
    expect(res.status).toBe(503)
  })
})
