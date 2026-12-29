import { describe, expect, test } from 'bun:test'
import type { FamilyDirectoryDetail } from '@sistemazero/core/family-directory'
import { Elysia } from 'elysia'
import type { FamilyDirectoryReader } from '../../src/domain/ports/family-directory.port'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { adminRoutes } from '../../src/interfaces/http/routes/admin.routes'
import { adminFamiliesRoutes } from '../../src/interfaces/http/routes/admin-families.routes'

const TOKEN = 'token-interno-de-teste'
const FAMILY = '11111111-1111-4111-8111-111111111111'
const USER = '22222222-2222-4222-8222-222222222222'

const detail: FamilyDirectoryDetail = {
  familyId: FAMILY,
  state: 'active',
  createdAt: '2026-03-01T12:00:00.000Z',
  guardians: [
    {
      userId: USER,
      name: 'Mariana Almeida',
      email: 'mariana@exemplo.com',
      permissions: ['manage_family', 'manage_billing'],
      principal: true,
      since: '2026-03-01T12:00:00.000Z',
    },
  ],
  children: [
    {
      profileId: '33333333-3333-4333-8333-333333333333',
      name: 'Theo',
      nickname: 'Raio Azul',
      ageYears: 9,
    },
  ],
  devices: [],
}

function app(calls: unknown[] = []) {
  const reader: FamilyDirectoryReader = {
    async search(input) {
      calls.push(input)
      return { items: [detail], total: 1 }
    },
    async get(familyId) {
      return familyId === FAMILY ? detail : null
    },
    async familiesOfUser(userId) {
      return userId === USER ? [FAMILY] : []
    },
  }
  const logger = { debug() {}, info() {}, warn() {}, error() {} }
  return new Elysia()
    .onError(({ code, error, set }) => {
      const response = buildErrorResponse({ code, error, logger } as never)
      set.status = response.status
      return response.body
    })
    .use(
      adminFamiliesRoutes({
        reader,
        internalToken: TOKEN,
        now: () => new Date('2026-03-03T13:00:00.000Z'),
      }),
    )
}

function headers(role = 'staff', status = 'active', token = TOKEN) {
  return {
    'x-internal-token': token,
    'x-auth-user-id': '44444444-4444-4444-8444-444444444444',
    'x-auth-user-role': role,
    'x-auth-user-status': status,
  }
}

const get = (server: ReturnType<typeof app>, path: string, h = headers()) =>
  server.handle(new Request(`http://localhost${path}`, { headers: h }))

describe('família para a equipe', () => {
  test('as rotas da família convivem com as de contas (o Auth sobe com as duas)', () => {
    const reader = { search: async () => ({ items: [], total: 0 }) } as never
    expect(() =>
      new Elysia()
        .use(adminFamiliesRoutes({ reader, internalToken: TOKEN }))
        .use(adminRoutes({ internalToken: TOKEN } as never)),
    ).not.toThrow()
    expect(() =>
      new Elysia()
        .use(adminRoutes({ internalToken: TOKEN } as never))
        .use(adminFamiliesRoutes({ reader, internalToken: TOKEN })),
    ).not.toThrow()
  })

  test('a equipe busca com o dia de São Paulo e o limite do contrato', async () => {
    const calls: unknown[] = []
    const res = await get(app(calls), '/auth/admin/families?q=%20Raio%20&limit=10')
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    expect(((await res.json()) as { total: number }).total).toBe(1)
    expect(calls).toEqual([{ q: 'Raio', limit: 10, offset: 0, today: '2026-03-03' }])
  })

  test('ficha da família e família de uma conta', async () => {
    const ficha = await get(app(), `/auth/admin/families/${FAMILY}`)
    expect(ficha.status).toBe(200)
    expect(((await ficha.json()) as FamilyDirectoryDetail).children[0]?.nickname).toBe('Raio Azul')
    const outra = await get(app(), '/auth/admin/families/55555555-5555-4555-8555-555555555555')
    expect(outra.status).toBe(404)
    const daConta = await get(app(), `/auth/admin/users/${USER}/family`)
    expect(await daConta.json()).toEqual({ familyIds: [FAMILY] })
  })

  test('cliente, conta inativa e chamada sem o token do gateway são barrados', async () => {
    expect((await get(app(), '/auth/admin/families', headers('customer'))).status).toBe(403)
    expect((await get(app(), '/auth/admin/families', headers('staff', 'blocked'))).status).toBe(403)
    expect(
      (await get(app(), '/auth/admin/families', headers('staff', 'active', 'outro'))).status,
    ).toBe(401)
  })

  test('limite acima do contrato e id que não é UUID não passam', async () => {
    expect((await get(app(), '/auth/admin/families?limit=500')).status).toBe(400)
    expect((await get(app(), '/auth/admin/families/nao-e-uuid')).status).toBe(400)
  })
})
