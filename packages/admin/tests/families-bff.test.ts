import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'

/**
 * Famílias no admin (melhoria do admin, Lote 7): a busca confere o contrato do core, tenta o
 * número do pedido pelo e-mail da cobrança e não chega ao gateway com id inválido; os chamados
 * da ficha nunca trazem caso protegido nem o resumo da IA.
 */
mock.module('server-only', () => ({}))
const originalGateway = { ...(await import('../src/server/gateway')) }
type Reply = { status: number; body: unknown }
let routes: Record<string, (query: Record<string, unknown>) => Reply> = {}
const calls: { path: string; query: Record<string, unknown> }[] = []
mock.module('../src/server/gateway', () => ({
  ...originalGateway,
  gatewayFetch: async (path: string, opts: { query?: Record<string, unknown> } = {}) => {
    calls.push({ path, query: opts.query ?? {} })
    const route = routes[path]
    return route ? route(opts.query ?? {}) : { status: 404, body: { error: { code: 'X' } } }
  },
}))
afterAll(() => mock.module('../src/server/gateway', () => originalGateway))

const { getFamily, listTicketsOfEmail, searchFamilies } = await import('../src/server/families')

const family = (id: string, email: string) => ({
  familyId: id,
  state: 'active',
  createdAt: '2026-03-01T12:00:00.000Z',
  guardians: [
    {
      userId: '22222222-2222-4222-8222-222222222222',
      name: 'Mariana',
      email,
      permissions: ['manage_family'],
      principal: true,
      since: '2026-03-01T12:00:00.000Z',
    },
  ],
  children: [],
})
const A = '11111111-1111-4111-8111-111111111111'
const B = '33333333-3333-4333-8333-333333333333'

beforeEach(() => {
  calls.length = 0
  routes = {}
})

describe('busca de famílias', () => {
  test('passa quando segue o contrato e vira 502 com campo a mais', async () => {
    routes['/auth/admin/families'] = () => ({
      status: 200,
      body: { items: [family(A, 'mariana@exemplo.com')], total: 1 },
    })
    const ok = await searchFamilies({ q: 'Mariana', limit: 20, offset: 0 })
    expect(ok.status).toBe(200)
    routes['/auth/admin/families'] = () => ({
      status: 200,
      body: { items: [{ ...family(A, 'x@y.com'), birthDate: '2017-01-01' }], total: 1 },
    })
    expect((await searchFamilies({ q: 'Mariana', limit: 20, offset: 0 })).status).toBe(502)
  })

  test('código exato da cobrança acha a família de quem pagou; pedaço de código não', async () => {
    routes['/auth/admin/families'] = (query) =>
      query.q === 'pai@exemplo.com'
        ? {
            status: 200,
            body: {
              items: [family(B, 'pai@exemplo.com'), family(A, 'outro-pai@exemplo.com')],
              total: 2,
            },
          }
        : { status: 200, body: { items: [], total: 0 } }
    routes['/payments/admin/payments'] = () => ({
      status: 200,
      body: {
        items: [
          { id: 'x', txid: 'E12345678ABC', customer: { email: 'PAI@exemplo.com' } },
          { id: 'y', txid: 'E12345678ABCD', customer: { email: 'estranho@exemplo.com' } },
        ],
      },
    })
    const result = await searchFamilies({ q: 'E12345678ABC', limit: 20, offset: 0 })
    expect(result.status).toBe(200)
    // Só a família com o e-mail EXATO de quem pagou a cobrança de código EXATO.
    expect((result.body as { items: { familyId: string }[] }).items.map((i) => i.familyId)).toEqual(
      [B],
    )
  })

  test('texto que não parece pedido não consulta cobranças', async () => {
    routes['/auth/admin/families'] = () => ({ status: 200, body: { items: [], total: 0 } })
    await searchFamilies({ q: 'Theo', limit: 20, offset: 0 })
    await searchFamilies({ q: '2026', limit: 20, offset: 0 })
    expect(calls.some((call) => call.path === '/payments/admin/payments')).toBe(false)
  })

  test('id que não é UUID nem chega ao gateway', async () => {
    expect((await getFamily('../x')).status).toBe(404)
    expect(calls).toEqual([])
  })
})

describe('chamados da ficha', () => {
  test('só os do próprio e-mail, sem caso protegido e sem resumo da IA', async () => {
    routes['/helpdesk/tickets'] = () => ({
      status: 200,
      body: {
        items: [
          {
            id: 't1',
            subject: 'Não consigo entrar',
            status: 'open',
            protection: 'standard',
            requesterEmail: 'Mariana@exemplo.com',
            createdAt: '2026-03-03T10:00:00.000Z',
            lastMessageAt: '2026-03-03T10:00:00.000Z',
            aiSummary: 'resumo',
          },
          {
            id: 't2',
            subject: 'Relato',
            status: 'new',
            protection: 'protected',
            requesterEmail: 'mariana@exemplo.com',
            createdAt: '2026-03-03T10:00:00.000Z',
            lastMessageAt: '2026-03-03T10:00:00.000Z',
          },
          {
            id: 't3',
            subject: 'Outra pessoa',
            status: 'open',
            protection: 'standard',
            requesterEmail: 'outra@exemplo.com',
            createdAt: '2026-03-03T10:00:00.000Z',
            lastMessageAt: '2026-03-03T10:00:00.000Z',
          },
        ],
        total: 3,
      },
    })
    const result = await listTicketsOfEmail('mariana@exemplo.com')
    expect(calls.at(-1)?.query).toEqual({
      requesterEmail: 'mariana@exemplo.com',
      protection: 'standard',
      limit: 10,
    })
    expect(result.body).toEqual({
      tickets: [
        {
          id: 't1',
          subject: 'Não consigo entrar',
          status: 'open',
          createdAt: '2026-03-03T10:00:00.000Z',
          lastMessageAt: '2026-03-03T10:00:00.000Z',
        },
      ],
    })
    expect((await listTicketsOfEmail('sem-arroba')).body).toEqual({ tickets: [] })
  })
})
