import { describe, expect, mock, test } from 'bun:test'
import type { SessionUser } from '../src/lib/types'

// `server-only` lança fora do React Server; neutraliza para testar os handlers.
mock.module('server-only', () => ({}))

const { createShellRoutes } = await import('../src/routes')

// O Members/Auth decide a guarda atual. A lista financeira de perfis não concede nem retira guarda.

const SID = '22222222-2222-4222-8222-222222222222'
const USER: SessionUser = {
  id: '99999999-9999-4999-8999-999999999999',
  email: 'parent@example.test',
  firstName: 'Pessoa',
  lastName: 'Teste',
  role: 'customer',
  status: 'active',
  kids: { kind: 'parent', sessionId: SID, authenticatedAt: 1_800_000_000 },
}
const ANA = '11111111-1111-4111-8111-111111111111'
const OUTRA = '33333333-3333-4333-8333-333333333333'

function routesWith(calls: unknown[], authorizeOther = false, user: SessionUser | null = USER) {
  return createShellRoutes({
    session: { getSession: async () => user },
    profiles: {
      list: async () => {
        calls.push(['financial-lookup'])
        return { status: 200, body: { profiles: [{ id: ANA, name: 'Ana' }] } }
      },
    },
    members: {
      getChildControls: async (id: string) => {
        calls.push(['get', id])
        if (id === OUTRA && !authorizeOther)
          return { status: 404, body: { error: { code: 'PROFILE_NOT_FOUND' } } }
        return { status: 200, body: { controls: { aiChat: true } } }
      },
      setChildControls: async (id: string, patch: unknown) => {
        calls.push(['set', id, patch])
        if (id === OUTRA && !authorizeOther)
          return { status: 404, body: { error: { code: 'PROFILE_NOT_FOUND' } } }
        return { status: 200, body: { controls: { aiChat: false } } }
      },
    },
  } as never)
}

function ctx(id: string) {
  return { params: Promise.resolve({ id }) }
}

function put(body: unknown, headers: Record<string, string> = {}) {
  return new Request('http://localhost/api/parents/children/x/controls', {
    method: 'PUT',
    headers: { 'content-type': 'application/json', 'x-sz-session': SID, ...headers },
    body: JSON.stringify(body),
  })
}

describe('chaves dos pais (shell.routes.parentChildControls)', () => {
  test('lê e grava as chaves de um filho da conta', async () => {
    const calls: unknown[] = []
    const routes = routesWith(calls)
    const read = await routes.parentChildControls.GET(
      new Request('http://localhost', { headers: { 'x-sz-session': SID } }),
      ctx(ANA),
    )
    expect(read.status).toBe(200)
    const saved = await routes.parentChildControls.PUT(put({ aiChat: false }), ctx(ANA))
    expect(saved.status).toBe(200)
    expect(await saved.json()).toEqual({ controls: { aiChat: false } })
    expect(calls).toEqual([
      ['get', ANA],
      ['set', ANA, { aiChat: false }],
    ])
  })

  test('perfil sem guarda segue a recusa atual do Members/Auth', async () => {
    const calls: unknown[] = []
    const routes = routesWith(calls)
    const read = await routes.parentChildControls.GET(
      new Request('http://localhost', { headers: { 'x-sz-session': SID } }),
      ctx(OUTRA),
    )
    expect(read.status).toBe(404)
    const saved = await routes.parentChildControls.PUT(put({ aiChat: false }), ctx(OUTRA))
    expect(saved.status).toBe(404)
    expect(calls).toEqual([
      ['get', OUTRA],
      ['set', OUTRA, { aiChat: false }],
    ])
  })

  test('acompanhante autorizado administra perfil fora da lista financeira', async () => {
    const calls: unknown[] = [],
      routes = routesWith(calls, true)
    expect(
      (
        await routes.parentChildControls.GET(
          new Request('http://localhost', { headers: { 'x-sz-session': SID } }),
          ctx(OUTRA),
        )
      ).status,
    ).toBe(200)
    expect((await routes.parentChildControls.PUT(put({ aiChat: false }), ctx(OUTRA))).status).toBe(
      200,
    )
    expect(calls).toEqual([
      ['get', OUTRA],
      ['set', OUTRA, { aiChat: false }],
    ])
  })

  test('pedido fora da régua é recusado antes de qualquer chamada', async () => {
    const calls: unknown[] = []
    const routes = routesWith(calls)
    for (const body of [{}, { aiChat: 'nao' }, { outra: true }, { dailyLimitMinutes: 61 }]) {
      const res = await routes.parentChildControls.PUT(put(body), ctx(ANA))
      expect(res.status).toBe(400)
    }
    expect(calls).toEqual([])
  })

  test('sem sessão parental própria, os dois caminhos recusam antes de consultar dados', async () => {
    const forbidden: (SessionUser | null)[] = [
      null,
      { ...USER, kids: undefined },
      { ...USER, status: 'blocked' },
      { ...USER, act: { sub: ANA, mode: 'readonly' } },
      { ...USER, act: { sub: ANA, mode: 'write' } },
      { ...USER, kids: { kind: 'student', sessionId: SID, deviceId: ANA, grantId: OUTRA } },
    ]
    for (const user of forbidden) {
      const calls: unknown[] = [],
        routes = routesWith(calls, false, user)
      expect(
        (
          await routes.parentChildControls.GET(
            new Request('http://localhost', { headers: { 'x-sz-session': SID } }),
            ctx(ANA),
          )
        ).status,
      ).toBe(user ? 403 : 401)
      expect((await routes.parentChildControls.PUT(put({ aiChat: false }), ctx(ANA))).status).toBe(
        user ? 403 : 401,
      )
      expect(calls).toHaveLength(0)
    }
  })
  test('documento antigo, ID inválido, origem cruzada e corpo excessivo não consultam nem alteram controles', async () => {
    const calls: unknown[] = [],
      routes = routesWith(calls)
    expect(
      (await routes.parentChildControls.GET(new Request('http://localhost'), ctx(ANA))).status,
    ).toBe(409)
    expect(
      (
        await routes.parentChildControls.PUT(
          put({ aiChat: false }, { 'x-sz-session': OUTRA }),
          ctx(ANA),
        )
      ).status,
    ).toBe(409)
    expect(
      (
        await routes.parentChildControls.GET(
          new Request('http://localhost', { headers: { 'x-sz-session': SID } }),
          ctx('../auth'),
        )
      ).status,
    ).toBe(404)
    expect(
      (
        await routes.parentChildControls.PUT(
          put({ aiChat: false }, { origin: 'https://foreign.example.test' }),
          ctx(ANA),
        )
      ).status,
    ).toBe(403)
    expect(
      (await routes.parentChildControls.PUT(put({ extra: 'a'.repeat(9_000) }), ctx(ANA))).status,
    ).toBe(413)
    expect(calls).toHaveLength(0)
  })
})
