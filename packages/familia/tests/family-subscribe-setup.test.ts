import { describe, expect, mock, test } from 'bun:test'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import type { CallOpts } from '@sistemazero/member-shell/server/gateway'
import { createFamilySubscribeSetupRoutes } from '../src/server/family-subscribe-setup'

const user: SessionUser = {
  id: '11111111-1111-4111-8111-111111111111',
  email: 'synthetic@example.invalid',
  firstName: 'Pessoa',
  lastName: 'Teste',
  role: 'customer',
  status: 'active',
  regularSessionId: '22222222-2222-4222-8222-222222222222',
}
const id = '33333333-3333-4333-8333-333333333333'
const family = (over: Record<string, unknown> = {}) => ({
  id,
  version: 1,
  state: 'active',
  principalUserId: user.id,
  createdAt: '2026-12-05T01:00:00.000Z',
  updatedAt: '2026-12-05T01:00:00.000Z',
  ...over,
})
function setup(body: unknown, status = 200, session: SessionUser | null = user) {
  const gateway = mock(async (_path: string, _options?: CallOpts) => ({
    status,
    body,
    headers: new Headers(),
  }))
  return {
    gateway,
    ...createFamilySubscribeSetupRoutes({ getSession: async () => session, gateway }),
  }
}
function request(body?: unknown, headers: Record<string, string> = {}) {
  const result = new Request('https://familia.test/api/familia/conta/assinatura/familia', {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      'x-sz-viewer': user.id,
      'content-type': 'application/json',
      origin: 'https://familia.test',
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
  // happy-dom omite Origin no construtor, ao contrário do Request de servidor.
  result.headers.set('origin', headers.origin ?? 'https://familia.test')
  return result
}

describe('FAM56 setup da assinatura: BFF com transportes dublês explícitos', () => {
  test('ausência só no diretório inteiro vazio; nenhum POST automático', async () => {
    const s = setup({ families: [], nextCursor: null })
    const result = await s.GET(request())
    expect(result.status).toBe(200)
    expect(await result.json()).toEqual({ state: 'absent' })
    expect(s.gateway.mock.calls).toHaveLength(1)
    expect(s.gateway.mock.calls[0]?.[0]).toBe('/auth/families')
    expect(s.gateway.mock.calls[0]?.[1]?.method).toBe('GET')
    expect(result.headers.get('cache-control')).toBe('private, no-store')
  })
  test('presença simples não expõe IDs; recuperação, ambiguidade e próxima página pedem atenção', async () => {
    for (const [families, nextCursor, state] of [
      [[family()], null, 'present'],
      [[family({ state: 'recovery_pending' })], null, 'attention'],
      [[family({ principalUserId: id })], null, 'present'],
      [[family(), family({ id: '44444444-4444-4444-8444-444444444444' })], null, 'attention'],
      [[family()], id, 'attention'],
    ] as const) {
      const result = await setup({ families, nextCursor }).GET(request())
      expect(await result.json()).toEqual({ state })
    }
  })
  test('FAM62: segundo adulto de família ativa chega à autorização factual da loja', async () => {
    const s = setup({ families: [family({ principalUserId: id })], nextCursor: null })
    const result = await s.GET(request())
    expect(await result.json()).toEqual({ state: 'present' })
    expect(s.gateway.mock.calls).toHaveLength(1)
    expect(s.gateway.mock.calls[0]?.[1]?.method).toBe('GET')
  })
  test('infra, diretório inválido, vazio com cursor e duplicação não viram ausência', async () => {
    for (const [body, status] of [
      [{}, 503],
      [{ families: [], nextCursor: id }, 200],
      [{ families: [family(), family()], nextCursor: null }, 200],
      [{ families: [family({ state: 'closed' })], nextCursor: null }, 200],
    ] as const) {
      const result = await setup(body, status).GET(request())
      expect(result.status).toBe(503)
      expect(JSON.stringify(await result.json())).not.toContain('absent')
    }
  })
  test('prepara só o requestId na operação atômica; ACK existente pode ter ID da outra aba', async () => {
    for (const outcome of ['created', 'existing'] as const) {
      const s = setup(
        {
          requestId: id,
          outcome,
          family: family(
            outcome === 'existing' ? { id: '55555555-5555-4555-8555-555555555555' } : {},
          ),
        },
        outcome === 'created' ? 201 : 200,
      )
      const response = await s.POST(request({ requestId: id }))
      expect(response.status).toBe(200)
      expect(await response.json()).toEqual({ state: 'present', requestId: id })
      expect(s.gateway.mock.calls[0]?.[0]).toBe('/auth/families/initial')
      expect(s.gateway.mock.calls[0]?.[1]?.body).toEqual({ requestId: id })
    }
  })
  test('nega body alternativo, viewer mudado e CSRF antes de chamar Auth', async () => {
    for (const req of [
      request({ requestId: id, accountId: user.id }),
      request({ requestId: id }, { 'x-sz-viewer': id }),
      request({ requestId: id }, { origin: 'https://outra.test' }),
    ]) {
      const s = setup({})
      expect((await s.POST(req)).status).toBeGreaterThanOrEqual(400)
      expect(s.gateway.mock.calls).toHaveLength(0)
    }
    const s = setup({})
    const large = request({ requestId: ' '.repeat(2050) })
    large.headers.set('content-length', '2100')
    expect((await s.POST(large)).status).toBe(400)
    expect((await s.POST(request({ requestId: ' '.repeat(2050) }))).status).toBe(400)
    expect(s.gateway.mock.calls).toHaveLength(0)
  })
  test('sem sessão/SID e suporte não chamam fonte; conflito e indisponível são distintos', async () => {
    const denied: (SessionUser | null)[] = [
      null,
      { ...user, regularSessionId: undefined },
      {
        ...user,
        act: { sub: id, email: 'team@example.invalid', name: 'Equipe', mode: 'readonly' },
      },
      { ...user, act: { sub: id, email: 'team@example.invalid', name: 'Equipe', mode: 'write' } },
    ]
    for (const session of denied) {
      const s = setup({}, 200, session)
      expect((await s.GET(request())).status).toBe(session === null ? 401 : 403)
      expect(s.gateway.mock.calls).toHaveLength(0)
    }
    for (const status of [401, 403, 409, 429, 503]) {
      const result = await setup({}, status).POST(request({ requestId: id }))
      expect(result.status).toBe(status)
      expect(result.headers.get('cache-control')).toBe('private, no-store')
    }
  })
  test('não aceita recibo de outro pedido, principal ou estado', async () => {
    for (const body of [
      { requestId: user.id, outcome: 'created', family: family() },
      { requestId: id, outcome: 'created', family: family({ principalUserId: id }) },
      { requestId: id, outcome: 'created', family: family({ state: 'recovery_pending' }) },
    ])
      expect((await setup(body, 201).POST(request({ requestId: id }))).status).toBe(503)
  })
})
